import 'server-only'
import type { PoolClient } from 'pg'
import { pool, tx } from './pg'
import { ready } from './schema'
import { roomNights, roomWorstNight, tourTaken } from './inventory'
import { rooms, roomBySlug, tourBySlug } from './catalog'
import { addDays, eachNight, monthDays, todayAtHotel } from './dates'
import { stayQuote, tourQuote } from './pricing'
import { newRef, roomsLeftForStay, roomsLeftPerDay, tourSlotsLeft } from './availability'

export { ready }

// Rooms left per night for one room type across a month (owner blocks count as taken).
export async function roomMonth(slug: string, month: string) {
  await ready()
  const room = roomBySlug(slug)!
  const days = monthDays(month)
  const nights = await roomNights(pool(), days[0], days[days.length - 1], slug)
  const taken = days.map((day) => {
    const n = nights.find((x) => x.day === day)
    return { day, taken: n ? n.booked + n.blocked : 0 }
  })
  return roomsLeftPerDay(room, taken)
}

// Rooms left for every room type for a given stay (the tightest night counts).
export async function stayAvailability(checkIn: string, checkOut: string) {
  await ready()
  const nights = eachNight(checkIn, checkOut)
  const rows = await roomNights(pool(), nights[0], nights[nights.length - 1])
  return roomsLeftForStay(
    rooms,
    rows.map((r) => ({ item: r.item, taken: r.booked + r.blocked })),
  )
}

export async function tourSlots(slug: string, from: string, days: number) {
  await ready()
  const tour = tourBySlug(slug)!
  const to = addDays(from, days - 1)
  const { rows } = await pool().query(
    `select tour_date::text as day, tour_time as time, sum(guests)::int as taken
       from bookings where kind = 'tour' and status = 'confirmed' and item = $1 and tour_date between $2 and $3
      group by tour_date, tour_time`,
    [slug, from, to],
  )
  return tourSlotsLeft(tour, from, days, rows)
}

export class SoldOut extends Error {}
/** A PayPal order that already paid for someone else's booking. */
export class PaypalOrderUsed extends Error {}

// paypalOrderId is set only when the guest paid up front with PayPal (sandbox); paymentStatus
// says whether the server confirmed that payment with PayPal.
export type NewBooking = (
  | {
      kind: 'room'
      item: string
      checkIn: string
      checkOut: string
      guests: number
      name: string
      email: string
      lang: string
    }
  | {
      kind: 'tour'
      item: string
      date: string
      time: string
      guests: number
      name: string
      email: string
      lang: string
    }
) & {
  paypalOrderId?: string | null
  paymentStatus?: 'verified' | 'unverified' | null
  /** The signed-in account the booking belongs to. */
  userId?: number | null
  /** Keep only this many confirmed bookings on the account (the shared demo account keeps 3). */
  keepLatest?: number
}

/** Cancels the account's older confirmed bookings past `keepLatest`, freeing their rooms. */
async function tidy(c: PoolClient, b: NewBooking) {
  if (!b.userId || !b.keepLatest) return
  await c.query(
    `update bookings set status = 'cancelled', cancelled_by = 'tidy', updated_at = now()
      where id in (select id from bookings where user_id = $1 and status = 'confirmed'
                    order by created_at desc, id desc offset $2)`,
    [b.userId, b.keepLatest],
  )
}

// Books atomically: an advisory lock per room type (or tour departure) means two
// people can't both take the last room, even if they press Confirm together.
export async function createBooking(b: NewBooking) {
  await ready()
  const paymentStatus = b.paypalOrderId ? (b.paymentStatus ?? 'unverified') : null
  const paid = paymentStatus === 'verified'
  return tx(async (c) => {
    if (b.paypalOrderId) {
      // A PayPal order pays for one booking only; the same guest retrying gets the booking it
      // already made, and anyone else is refused.
      await c.query(`select pg_advisory_xact_lock(hashtext($1))`, ['paypal:' + b.paypalOrderId])
      const { rows } = await c.query(
        `select ref, total, email, paid, payment_status from bookings where paypal_order_id = $1`,
        [b.paypalOrderId],
      )
      if (rows[0]) {
        if (String(rows[0].email).toLowerCase() !== b.email.toLowerCase()) throw new PaypalOrderUsed()
        return {
          ref: rows[0].ref as string,
          total: rows[0].total as number,
          paid: rows[0].paid as boolean,
          paymentStatus: (rows[0].payment_status as string | null) ?? (rows[0].paid ? 'verified' : 'unverified'),
          paypalOrderId: b.paypalOrderId,
        }
      }
    }
    if (b.kind === 'room') {
      const room = roomBySlug(b.item)!
      await c.query(`select pg_advisory_xact_lock(hashtext($1))`, ['room:' + b.item])
      const worst = await roomWorstNight(c, b.item, b.checkIn, b.checkOut)
      if (worst >= room.units) throw new SoldOut()
      const total = stayQuote(room.price, b.checkIn, b.checkOut).total
      const ref = newRef()
      await c.query(
        `insert into bookings (ref, kind, item, check_in, check_out, guests, name, email, lang, total, paid, paypal_order_id, payment_status, user_id) values ($1,'room',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
        [
          ref,
          b.item,
          b.checkIn,
          b.checkOut,
          b.guests,
          b.name,
          b.email,
          b.lang,
          total,
          paid,
          b.paypalOrderId || null,
          paymentStatus,
          b.userId ?? null,
        ],
      )
      await tidy(c, b)
      return { ref, total, paid, paymentStatus, paypalOrderId: b.paypalOrderId || null }
    }
    const tour = tourBySlug(b.item)!
    await c.query(`select pg_advisory_xact_lock(hashtext($1))`, [`tour:${b.item}:${b.date}:${b.time}`])
    const taken = await tourTaken(c, b.item, b.date, b.time)
    if (taken + b.guests > tour.seats) throw new SoldOut()
    const total = tourQuote(tour.price, b.guests).total
    const ref = newRef()
    await c.query(
      `insert into bookings (ref, kind, item, tour_date, tour_time, guests, name, email, lang, total, paid, paypal_order_id, payment_status, user_id) values ($1,'tour',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        ref,
        b.item,
        b.date,
        b.time,
        b.guests,
        b.name,
        b.email,
        b.lang,
        total,
        paid,
        b.paypalOrderId || null,
        paymentStatus,
        b.userId ?? null,
      ],
    )
    await tidy(c, b)
    return { ref, total, paid, paymentStatus, paypalOrderId: b.paypalOrderId || null }
  })
}

export type BookingRow = {
  ref: string
  kind: 'room' | 'tour'
  item: string
  check_in: string | null
  check_out: string | null
  tour_date: string | null
  tour_time: string | null
  guests: number
  name: string
  total: number
  status: string
  created_at: string
  paid: boolean
  paypal_order_id: string | null
  payment_status: 'verified' | 'unverified' | null
}

export async function findBooking(ref: string, email: string) {
  await ready()
  const { rows } = await pool().query(
    `select ref, kind, item, check_in::text, check_out::text, tour_date::text, tour_time, guests, name, total, status, created_at::text, paid, paypal_order_id, payment_status
       from bookings where ref = $1 and lower(email) = lower($2) and not demo`,
    [ref.toUpperCase(), email],
  )
  return (rows[0] as BookingRow | undefined) ?? null
}

export async function cancelBooking(ref: string, email: string) {
  await ready()
  const { rowCount } = await pool().query(
    `update bookings set status = 'cancelled', cancelled_by = 'guest', updated_at = now()
      where ref = $1 and lower(email) = lower($2) and not demo and status = 'confirmed'
        and coalesce(check_in, tour_date) > $3::date`,
    [ref.toUpperCase(), email, todayAtHotel()],
  )
  return (rowCount ?? 0) > 0
}
