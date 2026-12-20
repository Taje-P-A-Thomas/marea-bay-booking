import { toDate, eachNight } from './dates'

// High season mid-December to mid-April (+25%); Friday and Saturday nights +15%.
export function isHighSeason(date: string) {
  const d = toDate(date)
  const m = d.getUTCMonth() + 1
  const day = d.getUTCDate()
  return (m === 12 && day >= 15) || m <= 3 || (m === 4 && day <= 15)
}

export function nightlyRate(base: number, date: string) {
  const dow = toDate(date).getUTCDay()
  let rate = base
  if (isHighSeason(date)) rate *= 1.25
  if (dow === 5 || dow === 6) rate *= 1.15
  return Math.round(rate)
}

export function stayQuote(base: number, checkIn: string, checkOut: string) {
  const nights = eachNight(checkIn, checkOut).map((d) => ({ date: d, rate: nightlyRate(base, d) }))
  const subtotal = nights.reduce((s, n) => s + n.rate, 0)
  const taxes = Math.round(subtotal * 0.1)
  return { nights, subtotal, taxes, total: subtotal + taxes }
}

export function tourQuote(price: number, guests: number) {
  const subtotal = price * guests
  const taxes = Math.round(subtotal * 0.1)
  return { subtotal, taxes, total: subtotal + taxes }
}
