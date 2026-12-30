'use client'

import Link from 'next/link'
import { motion } from 'motion/react'
import { rooms, tours, type Locale } from '@/lib/catalog'
import { t } from '@/lib/i18n'
import { stayQuote } from '@/lib/pricing'
import { useLive } from '@/lib/useLive'
import Scene from './Scene'
import { Money } from '@/components/Currency'

export default function StayResults({
  locale,
  checkIn,
  checkOut,
  guests,
}: {
  locale: Locale
  checkIn: string
  checkOut: string
  guests: number
}) {
  const d = t(locale)
  const { data } = useLive<{ rooms: { slug: string; left: number }[] }>(
    `/api/availability/stay?in=${checkIn}&out=${checkOut}`,
  )
  const list = rooms.map((r) => ({
    r,
    left: data?.rooms.find((x) => x.slug === r.slug)?.left,
    q: stayQuote(r.price, checkIn, checkOut),
  }))
  const fits = list.filter((x) => x.r.guests >= guests)
  const anyFree = !data || fits.some((x) => (x.left ?? 1) > 0)

  return (
    <div>
      <p className="mb-5 flex items-center gap-2 text-sm text-ink/70">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" /> {d.results.live}
      </p>
      {!anyFree && <p className="mb-6 notice notice-pending">{d.results.none}</p>}
      <div className="grid gap-5">
        {list.map(({ r, left, q }, i) => {
          const tooSmall = r.guests < guests
          const soldOut = left === 0
          return (
            <motion.article
              key={r.slug}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className={`card-shadow grid overflow-hidden rounded-3xl bg-white sm:grid-cols-[280px_1fr] ${tooSmall || soldOut ? 'ring-1 ring-ink/10' : ''}`}
            >
              <Scene
                {...r.scene}
                id={`res-${r.slug}`}
                className={`h-48 w-full sm:h-full ${tooSmall || soldOut ? 'opacity-50 grayscale' : ''}`}
                label={r.name[locale]}
              />
              <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-serif text-2xl">{r.name[locale]}</h2>
                  <p className="mt-1 max-w-md text-sm text-ink/70">{r.blurb[locale]}</p>
                  <p className="mt-3 text-sm text-ink/70">
                    {d.rooms.upTo(r.guests)} · {r.beds[locale]} · {r.size} {d.rooms.size}
                  </p>
                  <p
                    className={`mt-2 text-sm font-semibold ${soldOut ? 'text-ink/70' : (left ?? 9) <= 2 ? 'text-amber-800' : 'text-lagoon'}`}
                  >
                    {left === undefined ? '…' : tooSmall ? d.results.tooMany(r.guests) : d.rooms.left(left)}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="font-serif text-3xl">
                    <Money usd={q.total} locale={locale} />
                  </p>
                  <p className="text-xs text-ink/70">
                    {d.search.nights(q.nights.length)} · {d.results.taxes}
                  </p>
                  {!tooSmall && !soldOut && left !== undefined && (
                    <Link
                      href={`/${locale}/book?kind=room&item=${r.slug}&in=${checkIn}&out=${checkOut}&guests=${guests}`}
                      className="btn btn-primary mt-3"
                    >
                      {d.results.select}
                    </Link>
                  )}
                </div>
              </div>
            </motion.article>
          )
        })}
      </div>

      <section className="mt-14">
        <h2 className="font-serif text-3xl">{d.upsell.title}</h2>
        <p className="mt-1 text-ink/70">{d.upsell.sub}</p>
        <div className="-mx-3 mt-4 flex snap-x gap-4 overflow-x-auto px-3 pb-8 pt-2 [scrollbar-width:thin]">
          {tours.map((x, i) => (
            <motion.div
              key={x.slug}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + i * 0.06 }}
              className="w-64 shrink-0 snap-start"
            >
              <Link
                href={`/${locale}/experiences/${x.slug}?from=${checkIn}`}
                className="card-shadow group block overflow-hidden rounded-3xl bg-white"
              >
                <div className="overflow-hidden">
                  <Scene
                    {...x.scene}
                    id={`up-${x.slug}`}
                    className="h-28 w-full transition duration-700 group-hover:scale-105"
                    label={x.name[locale]}
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-serif text-lg leading-tight">{x.name[locale]}</h3>
                  <p className="mt-1 text-sm text-ink/70">
                    {d.tours.hours(x.hours)} · <Money usd={x.price} locale={locale} /> {d.tours.perPerson}
                  </p>
                  <p className="mt-2 text-sm font-semibold text-lagoon">{d.upsell.see} →</p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  )
}
