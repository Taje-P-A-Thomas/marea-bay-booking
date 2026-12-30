import 'server-only'
import { pool } from './pg'
import { ready } from './schema'
import { roomNights } from './inventory'
import { rooms } from './catalog'
import { addDays, isISODate, todayAtHotel } from './dates'
import { maskEmail, maskName } from './passwords'
import { toCsv } from './csv'

// What the hotel owner reads: the day sheet, occupancy per night, the bookings list and its CSV.
// The demo owner gets the same view with guests' names and emails masked.

export type OwnerBooking = {
  id: number
  ref: string
  kind: 'room' | 'tour'
  item: string
  check_in: string | null
  check_out: string | null
  tour_date: string | null
  tour_time: string | null
  guests: number
  name: string
  email: string
  total: number
  status: 'confirmed' | 'cancelled'
  paid: boolean
  payment_status: 'verified' | 'unverified' | null
  demo: boolean
  account: boolean
  created_at: string
}

const COLUMNS = `id, ref, kind, item, check_in::text, check_out::text, tour_date::text, tour_time, guests, name, email,
  total, status, paid, payment_status, demo, (user_id is not null) as account, created_at::text`

const masked = (rows: OwnerBooking[], mask: boolean) =>
  mask ? rows.map((r) => ({ ...r, name: maskName(r.name), email: maskEmail(r.email) })) : rows

/** Arrivals, departures, guests in house and the day's trips, for one date (today by default). */
export async function daySheet(dateIn: unknown, mask: boolean) {
  await ready()
  const date = isISODate(dateIn) ? dateIn : todayAtHotel()
  const db = pool()
  const q = (where: string) =>
    db.query(`select ${COLUMNS} from bookings where status = 'confirmed' and ${where} order by name limit 200`, [date])
  const [arrivals, departures, inHouse, trips] = await Promise.all([
    q(`kind = 'room' and check_in = $1`),
    q(`kind = 'room' and check_out = $1`),
    db.query(
      `select count(*)::int as stays, coalesce(sum(guests), 0)::int as guests from bookings
        where status = 'confirmed' and kind = 'room' and check_in <= $1 and check_out > $1`,
      [date],
    ),
    db.query(
      `select item, tour_time as time, count(*)::int as bookings, sum(guests)::int as guests from bookings
        where status = 'confirmed' and kind = 'tour' and tour_date = $1 group by item, tour_time order by tour_time`,
      [date],
    ),
  ])
  return {
    date,
    arrivals: masked(arrivals.rows, mask),
    departures: masked(departures.rows, mask),
    inHouse: inHouse.rows[0] as { stays: number; guests: number },
    trips: trips.rows as { item: string; time: string; bookings: number; guests: number }[],
  }
}

/** Booked, blocked and free rooms per type for each night of a window (14 nights by default). */
export async function occupancy(fromIn: unknown, daysIn: unknown = 14) {
  await ready()
  const from = isISODate(fromIn) ? fromIn : todayAtHotel()
  const days = Math.min(31, Math.max(1, Number(daysIn) || 14))
  const to = addDays(from, days - 1)
  const rows = await roomNights(pool(), from, to)
  const nights = Array.from({ length: days }, (_, i) => addDays(from, i))
  const totalUnits = rooms.reduce((s, r) => s + r.units, 0)
  const perNight = nights.map((day) => {
    const cells = rooms.map((r) => {
      const n = rows.find((x) => x.item === r.slug && x.day === day)
      const booked = Math.min(r.units, n?.booked ?? 0)
      const blocked = Math.min(r.units - booked, n?.blocked ?? 0)
      return { slug: r.slug, units: r.units, booked, blocked, free: r.units - booked - blocked }
    })
    const booked = cells.reduce((s, c) => s + c.booked, 0)
    const blocked = cells.reduce((s, c) => s + c.blocked, 0)
    // Occupancy is booked rooms out of rooms on sale (blocked rooms aren't for sale that night).
    const onSale = totalUnits - blocked
    return { day, cells, booked, blocked, percent: onSale ? Math.round((booked / onSale) * 100) : 0 }
  })
  const avg = Math.round(perNight.reduce((s, n) => s + n.percent, 0) / perNight.length)
  return { from, to, totalUnits, nights: perNight, averagePercent: avg }
}

export type ListFilter = { status?: unknown; kind?: unknown; q?: unknown; page?: unknown; samples?: unknown }

function where(f: ListFilter) {
  const parts: string[] = []
  const args: unknown[] = []
  if (f.status === 'confirmed' || f.status === 'cancelled') parts.push(`status = $${args.push(f.status)}`)
  if (f.kind === 'room' || f.kind === 'tour') parts.push(`kind = $${args.push(f.kind)}`)
  if (f.samples !== '1' && f.samples !== true) parts.push('not demo')
  const q = typeof f.q === 'string' ? f.q.trim().slice(0, 60) : ''
  if (q) {
    const n = args.push(`%${q.replace(/[\\%_]/g, (c) => '\\' + c)}%`)
    parts.push(`(ref ilike $${n} or name ilike $${n} or email ilike $${n})`)
  }
  return { sql: parts.length ? 'where ' + parts.join(' and ') : '', args }
}

export const PAGE_SIZE = 25

/** Newest bookings first, 25 a page, filtered by status, kind and a search on ref, name or email. */
export async function listBookings(f: ListFilter, mask: boolean) {
  await ready()
  const w = where(f)
  const page = Math.max(1, Math.min(1000, Math.floor(Number(f.page) || 1)))
  const db = pool()
  const [list, count] = await Promise.all([
    db.query(
      `select ${COLUMNS} from bookings ${w.sql} order by created_at desc, id desc limit ${PAGE_SIZE} offset $${w.args.length + 1}`,
      [...w.args, (page - 1) * PAGE_SIZE],
    ),
    db.query(`select count(*)::int as n from bookings ${w.sql}`, w.args),
  ])
  return { page, pageSize: PAGE_SIZE, total: count.rows[0].n as number, bookings: masked(list.rows, mask) }
}

/** The same filter as the list, up to 5,000 rows, as CSV. */
export async function exportCsv(f: ListFilter, mask: boolean) {
  await ready()
  const w = where(f)
  const { rows } = await pool().query(
    `select ${COLUMNS} from bookings ${w.sql} order by created_at desc, id desc limit 5000`,
    w.args,
  )
  const header = [
    'Reference',
    'Type',
    'Item',
    'Check-in / date',
    'Check-out / time',
    'Guests',
    'Name',
    'Email',
    'Total (USD)',
    'Status',
    'Payment',
    'Booked at',
  ]
  const body = masked(rows, mask).map((r) => [
    r.ref,
    r.kind,
    r.item,
    r.check_in ?? r.tour_date,
    r.check_out ?? r.tour_time,
    r.guests,
    r.name,
    r.email,
    r.total,
    r.status,
    r.paid ? 'PayPal (sandbox)' : r.payment_status === 'unverified' ? 'PayPal not verified' : 'At the hotel',
    r.created_at,
  ])
  return toCsv([header, ...body])
}
