import { roomBySlug, tourBySlug } from './catalog'
import { addDays, isISODate, nightsBetween, todayAtHotel, toDate } from './dates'

export const bad = (msg: string, status = 400) => Response.json({ error: msg }, { status })

export function validStay(checkIn: unknown, checkOut: unknown): string | null {
  if (!isISODate(checkIn) || !isISODate(checkOut)) return 'Invalid dates'
  const today = todayAtHotel()
  if (checkIn < today) return 'Check-in is in the past'
  if (checkIn > addDays(today, 365)) return 'Too far ahead'
  const n = nightsBetween(checkIn, checkOut)
  if (n < 1 || n > 14) return 'Stays are 1 to 14 nights'
  return null
}

export function validEmail(e: unknown): e is string {
  return typeof e === 'string' && e.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
}

export function validName(n: unknown): n is string {
  return typeof n === 'string' && n.trim().length >= 2 && n.length <= 80
}

export function validTourSlot(slug: string, date: unknown, time: unknown): string | null {
  const tour = tourBySlug(slug)
  if (!tour) return 'Unknown experience'
  if (!isISODate(date) || typeof time !== 'string' || !tour.times.includes(time)) return 'Invalid departure'
  const today = todayAtHotel()
  if (date <= today || date > addDays(today, 180)) return 'Pick a date from tomorrow onwards'
  if (!tour.days.includes(toDate(date).getUTCDay())) return 'No departure that day'
  return null
}

export { roomBySlug, tourBySlug }
