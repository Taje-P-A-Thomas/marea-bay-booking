'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { isPaypalEnabled } from '@/lib/paypal'
import { AnimatePresence, motion } from 'motion/react'
import type { Locale, Room } from '@/lib/catalog'
import { addDays, nightsBetween, toDate } from '@/lib/dates'
import { intlTag, longDate, t } from '@/lib/i18n'
import { nightlyRate, stayQuote } from '@/lib/pricing'
import { useLive } from '@/lib/useLive'
import { Money } from '@/components/Currency'

type Day = { day: string; left: number }

function shiftMonth(m: string, n: number) {
  const [y, mo] = m.split('-').map(Number)
  const d = new Date(Date.UTC(y, mo - 1 + n, 1))
  return d.toISOString().slice(0, 7)
}

export default function RoomCalendar({ room, locale, today }: { room: Room; locale: Locale; today: string }) {
  const d = t(locale)
  const firstMonth = today.slice(0, 7)
  const [month, setMonth] = useState(firstMonth)
  const [checkIn, setIn] = useState<string | null>(null)
  const [checkOut, setOut] = useState<string | null>(null)
  const [guests, setGuests] = useState(Math.min(2, room.guests))
  const { data, updatedAt } = useLive<{ days: Day[] }>(`/api/availability/room?slug=${room.slug}&month=${month}`)
  const next = useLive<{ days: Day[] }>(`/api/availability/room?slug=${room.slug}&month=${shiftMonth(month, 1)}`)
  const all = useMemo(() => [...(data?.days || []), ...(next.data?.days || [])], [data, next.data])
  const leftOn = (day: string) => all.find((x) => x.day === day)?.left

  const rangeOk = useMemo(() => {
    if (!checkIn || !checkOut) return false
    for (let x = checkIn; x < checkOut; x = addDays(x, 1)) {
      const l = leftOn(x)
      if (l === 0) return false
    }
    return true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkIn, checkOut, all])

  const quote = checkIn && checkOut ? stayQuote(room.price, checkIn, checkOut) : null
  const locStr = intlTag[locale]
  const monthLabel = (m: string) =>
    toDate(m + '-01').toLocaleDateString(locStr, { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Date(Date.UTC(2023, 0, 1 + i)).toLocaleDateString(locStr, { weekday: 'narrow', timeZone: 'UTC' }),
  )

  function pick(day: string) {
    if (!checkIn || checkOut || day <= checkIn) {
      setIn(day)
      setOut(null)
      return
    }
    if (nightsBetween(checkIn, day) > 14) {
      setIn(day)
      return
    }
    setOut(day)
  }

  const renderMonth = (m: string, days: Day[]) => {
    const offset = toDate(m + '-01').getUTCDay()
    return (
      <div>
        <p className="mb-3 text-center font-serif text-lg first-letter:uppercase">{monthLabel(m)}</p>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-ink/70">
          {weekdays.map((w, i) => (
            <span key={i}>{w}</span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: offset }).map((_, i) => (
            <span key={`e${i}`} />
          ))}
          {days.map(({ day, left }) => {
            const past = day < today
            const inRange = checkIn && checkOut && day > checkIn && day < checkOut
            const edge = day === checkIn || day === checkOut
            const full = left === 0
            const low = left > 0 && left <= 2
            const disabled = past || (full && !(checkIn && !checkOut && day > checkIn))
            return (
              <button
                key={day}
                type="button"
                disabled={disabled}
                onClick={() => pick(day)}
                aria-pressed={!!edge}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-xl text-sm transition ${
                  edge
                    ? 'bg-lagoon text-white shadow'
                    : inRange
                      ? 'bg-lagoon/15'
                      : past
                        ? 'text-ink/25'
                        : full
                          ? 'text-ink/30 line-through'
                          : 'hover:bg-sand'
                }`}
              >
                <span className="font-semibold">{Number(day.slice(8))}</span>
                <span className="sr-only">{`${longDate(day, locale)}: ${d.rooms.left(left)}`}</span>
                {!past && !full && (
                  <span className={`text-[10px] leading-none ${edge ? 'text-white/90' : 'text-ink/70'}`}>
                    ${nightlyRate(room.price, day)}
                  </span>
                )}
                {!past && (
                  <span
                    className={`absolute right-1 top-1 h-1.5 w-1.5 rounded-full ${full ? 'bg-ink/20' : low ? 'bg-coral' : 'bg-emerald-500'}`}
                  />
                )}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="card-shadow rounded-3xl bg-white p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <button
            className="btn btn-line !h-10 !w-10 !p-0"
            onClick={() => setMonth(shiftMonth(month, -1))}
            disabled={month <= firstMonth}
            aria-label={d.calendar.prev}
          >
            ‹
          </button>
          <p className="text-sm font-medium text-lagoon" aria-live="polite">
            {checkIn && !checkOut ? d.calendar.pickOut : d.calendar.pickIn}
          </p>
          <button
            className="btn btn-line !h-10 !w-10 !p-0"
            onClick={() => setMonth(shiftMonth(month, 1))}
            disabled={month >= shiftMonth(firstMonth, 10)}
            aria-label={d.calendar.next}
          >
            ›
          </button>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          {data ? renderMonth(month, data.days) : <div className="aspect-square animate-pulse rounded-2xl bg-sand" />}
          <div className="hidden md:block">
            {next.data ? (
              renderMonth(shiftMonth(month, 1), next.data.days)
            ) : (
              <div className="aspect-square animate-pulse rounded-2xl bg-sand" />
            )}
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-ink/70">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {d.calendar.legend.free}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-coral" />
            {d.calendar.legend.low}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-ink/20" />
            {d.calendar.legend.full}
          </span>
          {updatedAt && (
            <span className="ml-auto flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              {d.results.live}
            </span>
          )}
        </div>
      </div>

      <aside className="card-shadow h-fit rounded-3xl bg-white p-6 lg:sticky lg:top-24">
        <p className="font-serif text-3xl">
          <Money usd={room.price} locale={locale} />{' '}
          <span className="font-sans text-base text-ink/70">/ {d.rooms.night}</span>
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl bg-sand p-3">
            <p className="label">{d.search.checkIn}</p>
            <p className="font-semibold">{checkIn ? longDate(checkIn, locale) : '—'}</p>
          </div>
          <div className="rounded-2xl bg-sand p-3">
            <p className="label">{d.search.checkOut}</p>
            <p className="font-semibold">{checkOut ? longDate(checkOut, locale) : '—'}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between rounded-2xl bg-sand p-3">
          <span className="label !mb-0">{d.search.guests}</span>
          <div className="flex items-center gap-3">
            <button
              className="h-8 w-8 rounded-full bg-white"
              onClick={() => setGuests((g) => Math.max(1, g - 1))}
              aria-label="−"
            >
              −
            </button>
            <span className="w-4 text-center font-semibold">{guests}</span>
            <button
              className="h-8 w-8 rounded-full bg-white"
              onClick={() => setGuests((g) => Math.min(room.guests, g + 1))}
              aria-label="+"
            >
              +
            </button>
          </div>
        </div>
        <AnimatePresence>
          {quote && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-5 space-y-1.5 border-t border-ink/10 pt-4 text-sm">
                <p className="flex justify-between">
                  <span>{d.search.nights(quote.nights.length)}</span>
                  <span>
                    <Money usd={quote.subtotal} locale={locale} />
                  </span>
                </p>
                <p className="flex justify-between text-ink/70">
                  <span>{d.book.taxes}</span>
                  <span>
                    <Money usd={quote.taxes} locale={locale} />
                  </span>
                </p>
                <p className="flex justify-between pt-1 text-lg font-semibold">
                  <span>{d.book.total}</span>
                  <span>
                    <Money usd={quote.total} locale={locale} />
                  </span>
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {checkIn && checkOut && !rangeOk && <p className="mt-3 text-sm text-coral-deep">{d.book.soldOut}</p>}
        <Link
          href={
            rangeOk ? `/${locale}/book?kind=room&item=${room.slug}&in=${checkIn}&out=${checkOut}&guests=${guests}` : '#'
          }
          aria-disabled={!rangeOk}
          className={`btn btn-coral mt-5 w-full ${rangeOk ? '' : 'pointer-events-none opacity-50'}`}
        >
          {d.nav.book}
        </Link>
        <p className="mt-3 text-center text-xs text-ink/70">{paypalOn ? d.pay.choice : d.book.payAtHotel}</p>
      </aside>
    </div>
  )
}

const paypalOn = isPaypalEnabled(process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID)
