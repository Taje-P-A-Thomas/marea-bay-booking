import { notFound } from 'next/navigation'
import { todayAtHotel, addDays, nightsBetween } from '@/lib/dates'
import { isLocale, longDate, t } from '@/lib/i18n'
import { validStay } from '@/lib/validate'
import SearchBar from '@/components/SearchBar'
import StayResults from '@/components/StayResults'

export const dynamic = 'force-dynamic'

export default async function Stay({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const d = t(locale)
  const sp = await searchParams
  const today = todayAtHotel()
  let checkIn = sp.in || addDays(today, 14)
  let checkOut = sp.out || addDays(checkIn, 3)
  if (validStay(checkIn, checkOut)) {
    checkIn = addDays(today, 14)
    checkOut = addDays(today, 17)
  }
  const guests = Math.min(5, Math.max(1, Number(sp.guests) || 2))
  return (
    <main className="mx-auto max-w-6xl px-5 pt-28">
      <h1 className="font-serif text-4xl sm:text-5xl">{d.results.title}</h1>
      <p className="mt-2 capitalize text-ink/70">
        {longDate(checkIn, locale)} → {longDate(checkOut, locale)} · {d.search.nights(nightsBetween(checkIn, checkOut))}{' '}
        · {guests} {d.search.guests.toLowerCase()}
      </p>
      <div className="my-8">
        <SearchBar
          locale={locale}
          today={today}
          initial={{ in: checkIn, out: checkOut, guests }}
          key={`${checkIn}${checkOut}${guests}`}
        />
      </div>
      <StayResults locale={locale} checkIn={checkIn} checkOut={checkOut} guests={guests} />
    </main>
  )
}
