import 'server-only'
import { Pool, type PoolClient } from 'pg'
import { rooms, tours, roomBySlug, tourBySlug } from './catalog'
import { addDays, eachNight, monthDays, todayAtHotel, toDate } from './dates'
import { stayQuote, tourQuote } from './pricing'
import { newRef, roomsLeftForStay, roomsLeftPerDay, tourSlotsLeft } from './availability'

const g = globalThis as unknown as { __mbPool?: Pool; __mbReady?: Promise<void> }

function pool() {
  if (!g.__mbPool) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL
    if (!url) throw new Error('DATABASE_URL is not set')
    g.__mbPool = new Pool({
      connectionString: url,
      max: 5,
      ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: true },
    })
  }
  return g.__mbPool
}

async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool().connect()
  try {
    await c.query('BEGIN')
    const r = await fn(c)
    await c.query('COMMIT')
    return r
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {})
    throw e
  } finally {
    c.release()
  }
}

// Small deterministic random generator for demo occupancy.
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

async function seedDemo(c: PoolClient, from: string, to: string) {
  const rand = rng(toDate(from).getTime() / 86400000)
  const values: unknown[] = []
  const rows: string[] = []
  const push = (r: unknown[]) => {
    const base = values.length
    rows.push(`(${r.map((_, i) => `$${base + i + 1}`).join(',')})`)
    values.push(...r)
  }
  for (const room of rooms) {
    // Fill each unit with back-to-back stays and gaps, leaving roughly 35–55% free.
    for (let u = 0; u < room.units; u++) {
      let d = from
      while (d < to) {
        const gap = Math.floor(rand() * 4)
        d = addDays(d, gap)
        const len = 1 + Math.floor(rand() * 4)
        const out = addDays(d, len)
        if (d >= to) break
        if (rand() < 0.62)
          push([
            'DEMO-' + Math.floor(rand() * 1e9).toString(36),
            'room',
            room.slug,
            d,
            out,
            null,
            null,
            Math.min(room.guests, 2),
            'Demo guest',
            'demo@example.com',
            'en',
            0,
            'confirmed',
            true,
          ])
        d = out
      }
    }
  }
  for (const tour of tours) {
    for (let d = from; d < to; d = addDays(d, 1)) {
      if (!tour.days.includes(toDate(d).getUTCDay())) continue
      for (const t of tour.times) {
        const taken = Math.floor(rand() * (tour.seats * 0.9))
        if (taken > 0)
          push([
            'DEMO-' + Math.floor(rand() * 1e9).toString(36),
            'tour',
            tour.slug,
            null,
            null,
            d,
            t,
            taken,
            'Demo group',
            'demo@example.com',
            'en',
            0,
            'confirmed',
            true,
          ])
      }
    }
  }
  // Insert in chunks to stay under the parameter limit.
  const per = 14
  const chunk = 400
  for (let i = 0; i < rows.length; i += chunk) {
    const part = rows.slice(i, i + chunk)
    const vals = values.slice(i * per, (i + part.length) * per)
    const sqlRows = part.map((_, j) => `(${Array.from({ length: per }, (_, k) => `$${j * per + k + 1}`).join(',')})`)
    await c.query(
      `insert into bookings (ref, kind, item, check_in, check_out, tour_date, tour_time, guests, name, email, lang, total, status, demo) values ${sqlRows.join(',')} on conflict (ref) do nothing`,
      vals,
    )
  }
}

export function ready() {
  if (!g.__mbReady) {
    g.__mbReady = (async () => {
      await tx(async (c) => {
        await c.query(`select pg_advisory_xact_lock(hashtext('marea-bay-schema'))`)
        await c.query(`
          create table if not exists bookings (
            id serial primary key,
            ref text not null unique,
            kind text not null check (kind in ('room','tour')),
            item text not null,
            check_in date, check_out date,
            tour_date date, tour_time text,
            guests int not null check (guests between 1 and 12),
            name text not null,
            email text not null,
            lang text not null default 'en',
            total int not null default 0,
            status text not null default 'confirmed' check (status in ('confirmed','cancelled')),
            demo boolean not null default false,
            created_at timestamptz not null default now()
          );
          create index if not exists bookings_room_idx on bookings (item, check_in, check_out) where kind = 'room' and status = 'confirmed';
          create index if not exists bookings_tour_idx on bookings (item, tour_date, tour_time) where kind = 'tour' and status = 'confirmed';
          -- Optional PayPal (sandbox) payment. Older rows keep the defaults: pay at the hotel.
          alter table bookings add column if not exists paid boolean not null default false;
          alter table bookings add column if not exists paypal_order_id text;
          create unique index if not exists bookings_paypal_idx on bookings (paypal_order_id) where paypal_order_id is not null;
          -- 'verified' once PayPal confirmed the payment on the server; 'unverified' means a PayPal
          -- order id was given but not confirmed yet, so the booking is not counted as paid.
          alter table bookings add column if not exists payment_status text;
        `)
        // Keep demo occupancy rolling forward so the calendar always looks lived-in.
        const today = todayAtHotel()
        const { rows } = await c.query(
          `select coalesce(max(check_in), $1::date - 1)::text as last from bookings where demo and kind = 'room'`,
          [today],
        )
        const last = (rows[0].last as string).slice(0, 10)
        if (last < addDays(today, 90)) await seedDemo(c, last < today ? today : addDays(last, 1), addDays(today, 180))
      })
    })().catch((e) => {
      g.__mbReady = undefined
      throw e
    })
  }
  return g.__mbReady
}

// Rooms left per night for one room type across a month.
export async function roomMonth(slug: string, month: string) {
  await ready()
  const room = roomBySlug(slug)!
  const days = monthDays(month)
  const { rows } = await pool().query(
    `select d::date::text as day, count(b.id)::int as taken
       from generate_series($2::date, $3::date, interval '1 day') d
       left join bookings b on b.kind = 'room' and b.status = 'confirmed' and b.item = $1 and b.check_in <= d::date and b.check_out > d::date
      group by d order by d`,
    [slug, days[0], days[days.length - 1]],
  )
  return roomsLeftPerDay(room, rows)
}

// Rooms left for every room type for a given stay (the tightest night counts).
export async function stayAvailability(checkIn: string, checkOut: string) {
  await ready()
  const nights = eachNight(checkIn, checkOut)
  const { rows } = await pool().query(
    `select b.item, d::date::text as day, count(b.id)::int as taken
       from generate_series($1::date, $2::date, interval '1 day') d
       join bookings b on b.kind = 'room' and b.status = 'confirmed' and b.check_in <= d::date and b.check_out > d::date
      group by b.item, d`,
    [nights[0], nights[nights.length - 1]],
  )
  return roomsLeftForStay(rooms, rows)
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
) & { paypalOrderId?: string | null; paymentStatus?: 'verified' | 'unverified' | null }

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
      const { rows } = await c.query(
        `select coalesce(max(cnt), 0)::int as worst from (
           select count(*) as cnt from generate_series($2::date, $3::date - 1, interval '1 day') d
             join bookings x on x.kind = 'room' and x.status = 'confirmed' and x.item = $1 and x.check_in <= d::date and x.check_out > d::date
            group by d) t`,
        [b.item, b.checkIn, b.checkOut],
      )
      if (rows[0].worst >= room.units) throw new SoldOut()
      const total = stayQuote(room.price, b.checkIn, b.checkOut).total
      const ref = newRef()
      await c.query(
        `insert into bookings (ref, kind, item, check_in, check_out, guests, name, email, lang, total, paid, paypal_order_id, payment_status) values ($1,'room',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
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
        ],
      )
      return { ref, total, paid, paymentStatus, paypalOrderId: b.paypalOrderId || null }
    }
    const tour = tourBySlug(b.item)!
    await c.query(`select pg_advisory_xact_lock(hashtext($1))`, [`tour:${b.item}:${b.date}:${b.time}`])
    const { rows } = await c.query(
      `select coalesce(sum(guests),0)::int as taken from bookings where kind='tour' and status='confirmed' and item=$1 and tour_date=$2 and tour_time=$3`,
      [b.item, b.date, b.time],
    )
    if (rows[0].taken + b.guests > tour.seats) throw new SoldOut()
    const total = tourQuote(tour.price, b.guests).total
    const ref = newRef()
    await c.query(
      `insert into bookings (ref, kind, item, tour_date, tour_time, guests, name, email, lang, total, paid, paypal_order_id, payment_status) values ($1,'tour',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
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
      ],
    )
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
    `update bookings set status = 'cancelled'
      where ref = $1 and lower(email) = lower($2) and not demo and status = 'confirmed'
        and coalesce(check_in, tour_date) > $3::date`,
    [ref.toUpperCase(), email, todayAtHotel()],
  )
  return (rowCount ?? 0) > 0
}
