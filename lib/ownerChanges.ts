import 'server-only'
import { pool, tx } from './pg'
import { ready } from './schema'
import { SoldOut } from './db'

export { SoldOut }
import { roomNights, roomWorstNight, tourTaken } from './inventory'
import { roomBySlug, tourBySlug } from './catalog'
import { addDays, isISODate, nightsBetween, todayAtHotel } from './dates'
import { stayQuote, tourQuote } from './pricing'
import { validStay, validTourSlot } from './validate'

// What the owner changes: cancel or move a booking, and take rooms out of sale. Every change runs
// in a transaction behind the same advisory locks as a new booking, so it can't double-book a room.

export class ChangeRefused extends Error {
  readonly code: string
  constructor(code: string) {
    super(code)
    this.code = code
  }
}

/** Cancels any confirmed booking that hasn't ended yet. */
export async function ownerCancel(ref: string) {
  await ready()
  const { rows } = await pool().query(
    `update bookings set status = 'cancelled', cancelled_by = 'owner', updated_at = now()
      where ref = $1 and status = 'confirmed' and coalesce(check_out, tour_date + 1) > $2::date
      returning ref, paid, total`,
    [ref.trim().toUpperCase(), todayAtHotel()],
  )
  if (!rows[0]) throw new ChangeRefused('cannot_cancel')
  return rows[0] as { ref: string; paid: boolean; total: number }
}

export type Changes = { checkIn?: unknown; checkOut?: unknown; date?: unknown; time?: unknown; guests?: unknown }

/** Moves a booking to new dates (or a new departure) and/or a new party size, re-pricing it on the server. */
export async function ownerModify(ref: string, ch: Changes) {
  await ready()
  return tx(async (c) => {
    const { rows } = await c.query(
      `select id, ref, kind, item, status, paid, total, guests, check_in::text, check_out::text, tour_date::text, tour_time
         from bookings where ref = $1 for update`,
      [ref.trim().toUpperCase()],
    )
    const b = rows[0]
    if (!b) throw new ChangeRefused('not_found')
    if (b.status !== 'confirmed') throw new ChangeRefused('not_confirmed')
    const guests = ch.guests === undefined ? b.guests : Number(ch.guests)
    let total: number
    if (b.kind === 'room') {
      const room = roomBySlug(b.item)!
      const checkIn = (ch.checkIn ?? b.check_in) as string
      const checkOut = (ch.checkOut ?? b.check_out) as string
      const err = validStay(checkIn, checkOut)
      if (err) throw new ChangeRefused('bad_dates')
      if (!Number.isInteger(guests) || guests < 1 || guests > room.guests) throw new ChangeRefused('bad_guests')
      await c.query(`select pg_advisory_xact_lock(hashtext($1))`, ['room:' + b.item])
      if ((await roomWorstNight(c, b.item, checkIn, checkOut, b.id)) >= room.units) throw new SoldOut()
      total = stayQuote(room.price, checkIn, checkOut).total
      if (b.paid && total !== b.total) throw new ChangeRefused('paid_total')
      await c.query(
        `update bookings set check_in = $2, check_out = $3, guests = $4, total = $5, updated_at = now() where id = $1`,
        [b.id, checkIn, checkOut, guests, total],
      )
    } else {
      const tour = tourBySlug(b.item)!
      const date = (ch.date ?? b.tour_date) as string
      const time = (ch.time ?? b.tour_time) as string
      if (validTourSlot(b.item, date, time)) throw new ChangeRefused('bad_departure')
      if (!Number.isInteger(guests) || guests < 1 || guests > 8) throw new ChangeRefused('bad_guests')
      await c.query(`select pg_advisory_xact_lock(hashtext($1))`, [`tour:${b.item}:${date}:${time}`])
      if ((await tourTaken(c, b.item, date, time, b.id)) + guests > tour.seats) throw new SoldOut()
      total = tourQuote(tour.price, guests).total
      if (b.paid && total !== b.total) throw new ChangeRefused('paid_total')
      await c.query(
        `update bookings set tour_date = $2, tour_time = $3, guests = $4, total = $5, updated_at = now() where id = $1`,
        [b.id, date, time, guests, total],
      )
    }
    return { ref: b.ref as string, total }
  })
}

export type Block = {
  id: number
  item: string
  start_date: string
  end_date: string
  units: number
  reason: string
  demo: boolean
}

/** Blocks that haven't ended, soonest first. */
export async function listBlocks() {
  await ready()
  const { rows } = await pool().query(
    `select id, item, start_date::text, end_date::text, units, reason, demo from room_blocks
      where end_date > $1 order by start_date, id limit 100`,
    [todayAtHotel()],
  )
  return rows as Block[]
}

/** Takes rooms out of sale for some nights, only from rooms that are still free on every one of them. */
export async function createBlock(
  b: { item: unknown; start: unknown; end: unknown; units: unknown; reason: unknown },
  by: number,
) {
  await ready()
  const room = roomBySlug(String(b.item))
  if (!room) throw new ChangeRefused('bad_room')
  if (!isISODate(b.start) || !isISODate(b.end) || b.end <= b.start) throw new ChangeRefused('bad_dates')
  if (b.start < todayAtHotel() || nightsBetween(b.start, b.end) > 60 || b.start > addDays(todayAtHotel(), 365))
    throw new ChangeRefused('bad_dates')
  const units = Number(b.units)
  if (!Number.isInteger(units) || units < 1 || units > room.units) throw new ChangeRefused('bad_units')
  const reason = typeof b.reason === 'string' ? b.reason.trim().slice(0, 80) : ''
  const start = b.start
  const end = b.end
  return tx(async (c) => {
    await c.query(`select pg_advisory_xact_lock(hashtext($1))`, ['room:' + room.slug])
    const nights = await roomNights(c, start, addDays(end, -1), room.slug)
    const busiest = Math.max(0, ...nights.map((n) => n.booked + n.blocked))
    if (busiest + units > room.units) throw new ChangeRefused('not_enough_free')
    const { rows } = await c.query(
      `insert into room_blocks (item, start_date, end_date, units, reason, created_by) values ($1, $2, $3, $4, $5, $6)
       returning id, item, start_date::text, end_date::text, units, reason, demo`,
      [room.slug, start, end, units, reason, by],
    )
    return rows[0] as Block
  })
}

export async function deleteBlock(id: unknown) {
  await ready()
  const n = Number(id)
  if (!Number.isInteger(n) || n < 1) throw new ChangeRefused('not_found')
  const { rowCount } = await pool().query(`delete from room_blocks where id = $1`, [n])
  if (!rowCount) throw new ChangeRefused('not_found')
}
