import 'server-only'
import type { PoolClient } from 'pg'

// What is already spoken for, read inside a booking transaction (after the advisory lock), so the
// answer can't change before the INSERT or UPDATE that relies on it. Owner blocks count as booked.

type Q = Pick<PoolClient, 'query'>

/** Rooms of one type taken on the busiest night of a stay (bookings + blocked units). */
export async function roomWorstNight(c: Q, item: string, checkIn: string, checkOut: string, exceptId = 0) {
  const { rows } = await c.query(
    `select coalesce(max(taken), 0)::int as worst from (
       select d::date as day,
              (select count(*) from bookings x
                where x.kind = 'room' and x.status = 'confirmed' and x.item = $1 and x.id <> $4
                  and x.check_in <= d::date and x.check_out > d::date)
            + (select coalesce(sum(k.units), 0) from room_blocks k
                where k.item = $1 and k.start_date <= d::date and k.end_date > d::date) as taken
         from generate_series($2::date, $3::date - 1, interval '1 day') d) t`,
    [item, checkIn, checkOut, exceptId],
  )
  return rows[0].worst as number
}

/** Seats taken on one tour departure. */
export async function tourTaken(c: Q, item: string, date: string, time: string, exceptId = 0) {
  const { rows } = await c.query(
    `select coalesce(sum(guests), 0)::int as taken from bookings
      where kind = 'tour' and status = 'confirmed' and item = $1 and tour_date = $2 and tour_time = $3 and id <> $4`,
    [item, date, time, exceptId],
  )
  return rows[0].taken as number
}

/** Booked and blocked rooms per type per night over a date range (inclusive). */
export async function roomNights(c: Q, from: string, to: string, item?: string) {
  const { rows } = await c.query(
    `select item, day, sum(booked)::int as booked, sum(blocked)::int as blocked from (
       select b.item, d::date::text as day, count(b.id) as booked, 0 as blocked
         from generate_series($1::date, $2::date, interval '1 day') d
         join bookings b on b.kind = 'room' and b.status = 'confirmed' and b.check_in <= d::date and b.check_out > d::date
        where $3::text is null or b.item = $3
        group by b.item, d
       union all
       select k.item, d::date::text, 0, sum(k.units)
         from generate_series($1::date, $2::date, interval '1 day') d
         join room_blocks k on k.start_date <= d::date and k.end_date > d::date
        where $3::text is null or k.item = $3
        group by k.item, d
     ) t group by item, day`,
    [from, to, item ?? null],
  )
  return rows as { item: string; day: string; booked: number; blocked: number }[]
}
