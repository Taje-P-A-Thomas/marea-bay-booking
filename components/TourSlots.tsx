'use client'

import Link from 'next/link'
import { isPaypalEnabled } from '@/lib/paypal'
import { useState, useSyncExternalStore } from 'react'
import { motion } from 'motion/react'
import type { Locale, Tour } from '@/lib/catalog'
import { addDays, hotelTimeInZone } from '@/lib/dates'
import { intlTag, longDate, t } from '@/lib/i18n'
import { tourQuote } from '@/lib/pricing'
import { useLive } from '@/lib/useLive'
import { Money } from '@/components/Currency'

type Slot = { day: string; time: string; left: number }

export default function TourSlots({
  tour,
  locale,
  today,
  start,
}: {
  tour: Tour
  locale: Locale
  today: string
  start?: string
}) {
  const d = t(locale)
  const [from, setFrom] = useState(
    start && start > addDays(today, 1) && start <= addDays(today, 150) ? start : addDays(today, 1),
  )
  const [sel, setSel] = useState<Slot | null>(null)
  const [guests, setGuests] = useState(2)
  const { data } = useLive<{ slots: Slot[] }>(`/api/availability/tour?slug=${tour.slug}&from=${from}&days=14`)
  const byDay = new Map<string, Slot[]>()
  data?.slots.forEach((s) => byDay.set(s.day, [...(byDay.get(s.day) || []), s]))
  const live = sel && data?.slots.find((s) => s.day === sel.day && s.time === sel.time)
  const fits = live ? live.left >= guests : false
  const q = tourQuote(tour.price, guests)
  // Departure times are the hotel's; after the page loads, also show the visitor's own clock.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
  const yours = (s: { day: string; time: string }) => (mounted ? hotelTimeInZone(s.day, s.time, intlTag[locale]) : null)

  return (
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="card-shadow rounded-3xl bg-white p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-xl">{d.tours.pick}</h2>
          <div className="flex gap-2">
            <button
              className="btn btn-line !h-10 !w-10 !p-0"
              disabled={from <= addDays(today, 1)}
              onClick={() => setFrom(addDays(from, -14) < addDays(today, 1) ? addDays(today, 1) : addDays(from, -14))}
              aria-label={d.calendar.prev}
            >
              ‹
            </button>
            <button
              className="btn btn-line !h-10 !w-10 !p-0"
              disabled={from >= addDays(today, 150)}
              onClick={() => setFrom(addDays(from, 14))}
              aria-label={d.calendar.next}
            >
              ›
            </button>
          </div>
        </div>
        {!data ? (
          <div className="grid gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-2xl bg-sand" />
            ))}
          </div>
        ) : (
          <div className="grid gap-2">
            {[...byDay.entries()].map(([day, slots], i) => (
              <motion.div
                key={day}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                className="flex flex-wrap items-center gap-2 rounded-2xl bg-sand/60 p-2.5"
              >
                <span className="w-32 text-sm font-semibold capitalize">{longDate(day, locale)}</span>
                {slots.map((s) => {
                  const active = sel?.day === s.day && sel?.time === s.time
                  return (
                    <button
                      key={s.time}
                      disabled={s.left === 0}
                      onClick={() => setSel(s)}
                      aria-pressed={active}
                      className={`rounded-xl px-3 py-2 text-left text-sm transition ${active ? 'bg-lagoon text-white' : s.left === 0 ? 'bg-white/50 text-ink/30' : 'bg-white hover:ring-2 hover:ring-lagoon/40'}`}
                    >
                      <span className="block font-semibold">{s.time}</span>
                      <span
                        className={`block text-xs ${active ? 'text-white/80' : s.left <= 3 && s.left > 0 ? 'text-coral-deep' : 'text-ink/70'}`}
                      >
                        {d.tours.seatsLeft(s.left)}
                      </span>
                    </button>
                  )
                })}
              </motion.div>
            ))}
          </div>
        )}
      </div>
      <aside className="card-shadow h-fit rounded-3xl bg-white p-6 lg:sticky lg:top-24">
        <p className="font-serif text-3xl">
          <Money usd={tour.price} locale={locale} />{' '}
          <span className="font-sans text-base text-ink/70">{d.tours.perPerson}</span>
        </p>
        <div className="mt-4 rounded-2xl bg-sand p-3 text-sm">
          <p className="label">{d.tours.pick}</p>
          <p className="font-semibold capitalize">{sel ? `${longDate(sel.day, locale)} · ${sel.time}` : '—'}</p>
          {sel && (
            <p className="mt-0.5 text-xs text-ink/70">
              {d.time.atHotel}
              {yours(sel) ? ` · ${d.time.yours(yours(sel) as string)}` : ''}
            </p>
          )}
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
              onClick={() => setGuests((g) => Math.min(8, g + 1))}
              aria-label="+"
            >
              +
            </button>
          </div>
        </div>
        <div className="mt-5 space-y-1.5 border-t border-ink/10 pt-4 text-sm">
          <p className="flex justify-between">
            <span>
              {guests} × <Money usd={tour.price} locale={locale} />
            </span>
            <span>
              <Money usd={q.subtotal} locale={locale} />
            </span>
          </p>
          <p className="flex justify-between text-ink/70">
            <span>{d.book.taxes}</span>
            <span>
              <Money usd={q.taxes} locale={locale} />
            </span>
          </p>
          <p className="flex justify-between pt-1 text-lg font-semibold">
            <span>{d.book.total}</span>
            <span>
              <Money usd={q.total} locale={locale} />
            </span>
          </p>
        </div>
        {sel && live && !fits && <p className="mt-3 text-sm text-coral-deep">{d.tours.seatsLeft(live.left)}</p>}
        <Link
          href={
            sel && fits
              ? `/${locale}/book?kind=tour&item=${tour.slug}&date=${sel.day}&time=${sel.time}&guests=${guests}`
              : '#'
          }
          aria-disabled={!fits}
          className={`btn btn-coral mt-5 w-full ${fits ? '' : 'pointer-events-none opacity-50'}`}
        >
          {d.nav.book}
        </Link>
        <p className="mt-3 text-center text-xs text-ink/70">{paypalOn ? d.pay.choice : d.book.payAtHotel}</p>
      </aside>
    </div>
  )
}

const paypalOn = isPaypalEnabled(process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID)
