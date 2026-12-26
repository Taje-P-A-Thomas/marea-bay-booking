// Turning booked counts into "rooms left" and "seats left". Pure functions; the SQL lives in db.ts.
import type { Room, Tour } from './catalog'
import { addDays, toDate } from './dates'

/** Rooms left for each room type over a stay: the tightest night counts. */
export function roomsLeftForStay(rooms: Room[], taken: { item: string; taken: number }[]) {
  return rooms.map((r) => {
    const worst = Math.max(0, ...taken.filter((x) => x.item === r.slug).map((x) => x.taken))
    return { slug: r.slug, left: Math.max(0, r.units - worst) }
  })
}

/** Rooms left per night for one room type, from the booked count per day. */
export function roomsLeftPerDay(room: Room, taken: { day: string; taken: number }[]) {
  return taken.map((r) => ({ day: r.day.slice(0, 10), left: Math.max(0, room.units - r.taken) }))
}

/** Every departure of a tour in the window (only on the days it runs), with seats left. */
export function tourSlotsLeft(
  tour: Tour,
  from: string,
  days: number,
  taken: { day: string; time: string; taken: number }[],
) {
  const to = addDays(from, days - 1)
  const out: { day: string; time: string; left: number }[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) {
    if (!tour.days.includes(toDate(d).getUTCDay())) continue
    for (const t of tour.times) {
      const n = taken.find((r) => r.day.slice(0, 10) === d && r.time === t)?.taken ?? 0
      out.push({ day: d, time: t, left: Math.max(0, tour.seats - n) })
    }
  }
  return out
}

/** A booking reference like MB-7KQ2XD, from letters and digits that can't be misread. */
export function newRef(random: () => number = Math.random) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let s = 'MB-'
  for (let i = 0; i < 6; i++) s += chars[Math.floor(random() * chars.length)]
  return s
}
