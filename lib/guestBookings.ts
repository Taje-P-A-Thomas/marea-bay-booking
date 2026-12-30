import 'server-only'
import { pool } from './pg'
import { ready } from './schema'
import { createBooking, SoldOut, type BookingRow } from './db'
import { addDays, todayAtHotel, toDate } from './dates'
import { rooms, tours } from './catalog'
import { DEMO_GUEST, type User } from './auth'

// "My bookings": a guest sees and cancels only the bookings on their own account. Bookings made
// signed out join the account only with their reference and the email they were made with.

const COLUMNS = `ref, kind, item, check_in::text, check_out::text, tour_date::text, tour_time, guests, name, total,
  status, created_at::text, paid, paypal_order_id, payment_status`

export async function listMine(userId: number) {
  await ready()
  const { rows } = await pool().query(
    `select ${COLUMNS} from bookings where user_id = $1
      order by (status = 'confirmed' and coalesce(check_out, tour_date + 1) > $2::date) desc,
               coalesce(check_in, tour_date) asc
      limit 50`,
    [userId, todayAtHotel()],
  )
  return rows as BookingRow[]
}

/** Adds a booking made signed out to this account. Null when nothing matches (or it is someone else's). */
export async function claim(userId: number, ref: string, email: string) {
  await ready()
  const { rows } = await pool().query(
    `update bookings set user_id = $1, updated_at = now()
      where ref = $2 and lower(email) = lower($3) and not demo and (user_id is null or user_id = $1)
      returning ${COLUMNS}`,
    [userId, ref.trim().toUpperCase(), email.trim()],
  )
  return (rows[0] as BookingRow | undefined) ?? null
}

/** Cancels one of the account's own bookings; free until the day before arrival. */
export async function cancelMine(userId: number, ref: string) {
  await ready()
  const { rows } = await pool().query(
    `update bookings set status = 'cancelled', cancelled_by = 'guest', updated_at = now()
      where user_id = $1 and ref = $2 and status = 'confirmed' and coalesce(check_in, tour_date) > $3::date
      returning ${COLUMNS}`,
    [userId, ref.trim().toUpperCase(), todayAtHotel()],
  )
  return (rows[0] as BookingRow | undefined) ?? null
}

/** The shared demo guest always opens with a stay and a trip booked, so "My bookings" isn't empty. */
export async function seedDemoGuest(user: User) {
  if (!user.demo || user.role !== 'guest') return
  const today = todayAtHotel()
  const { rows } = await pool().query(
    `select count(*)::int as n from bookings where user_id = $1 and status = 'confirmed' and coalesce(check_in, tour_date) > $2::date`,
    [user.id, today],
  )
  if (rows[0].n >= 2) return
  const who = { name: DEMO_GUEST.name, email: DEMO_GUEST.email, lang: 'en', userId: user.id, keepLatest: 3 }
  // A two-night stay about a month out, in the first room type with space.
  for (const room of rooms) {
    for (const offset of [28, 35, 42]) {
      try {
        const checkIn = addDays(today, offset)
        await createBooking({
          kind: 'room',
          item: room.slug,
          checkIn,
          checkOut: addDays(checkIn, 2),
          guests: 2,
          ...who,
        })
        return seedTrip(today, who)
      } catch (e) {
        if (!(e instanceof SoldOut)) throw e
      }
    }
  }
}

async function seedTrip(today: string, who: { name: string; email: string; lang: string; userId: number }) {
  const tour = tours[0]
  for (let i = 29; i < 45; i++) {
    const date = addDays(today, i)
    if (!tour.days.includes(toDate(date).getUTCDay())) continue
    try {
      await createBooking({
        kind: 'tour',
        item: tour.slug,
        date,
        time: tour.times[0],
        guests: 2,
        ...who,
        keepLatest: 3,
      })
      return
    } catch (e) {
      if (!(e instanceof SoldOut)) throw e
    }
  }
}
