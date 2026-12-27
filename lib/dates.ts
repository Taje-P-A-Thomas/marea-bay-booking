// Dates are plain YYYY-MM-DD strings handled in UTC, so a night is a night
// whatever the visitor's time zone. "Today" is the hotel's (America/Jamaica).
export const DAY = 86400000

export function todayAtHotel(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Jamaica' })
}
export const toDate = (s: string) => new Date(s + 'T00:00:00Z')
export const fmt = (d: Date) => d.toISOString().slice(0, 10)
export const addDays = (s: string, n: number) => fmt(new Date(toDate(s).getTime() + n * DAY))
export const nightsBetween = (a: string, b: string) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / DAY)
export const isISODate = (s: unknown): s is string =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(toDate(s).getTime()) && fmt(toDate(s)) === s

export function eachNight(checkIn: string, checkOut: string): string[] {
  const out: string[] = []
  for (let d = checkIn; d < checkOut; d = addDays(d, 1)) out.push(d)
  return out
}

export function monthDays(month: string): string[] {
  // month = YYYY-MM
  const [y, m] = month.split('-').map(Number)
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return Array.from({ length: n }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
}

// The hotel keeps Jamaica time, UTC-5 all year (no daylight saving).
// Turns a departure ("2027-01-08", "09:00") into the visitor's own clock time,
// or null when their clock already matches the hotel's.
export function hotelTimeInZone(day: string, time: string, intlTag: string, timeZone?: string): string | null {
  const at = new Date(`${day}T${time}:00-05:00`)
  const zone = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone
  const opts = { hour: 'numeric', minute: '2-digit', timeZone: zone } as const
  const mine = at.toLocaleTimeString(intlTag, opts)
  const hotel = at.toLocaleTimeString(intlTag, { ...opts, timeZone: 'America/Jamaica' })
  return mine === hotel ? null : mine
}
