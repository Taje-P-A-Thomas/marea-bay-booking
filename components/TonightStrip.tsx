'use client'

import Link from 'next/link'
import { rooms, type Locale } from '@/lib/catalog'
import { addDays } from '@/lib/dates'
import { t } from '@/lib/i18n'
import { nightlyRate } from '@/lib/pricing'
import { useLive } from '@/lib/useLive'
import { Money } from '@/components/Currency'

// Live count of what is still free tonight, straight from the booking database.
export default function TonightStrip({ locale, today }: { locale: Locale; today: string }) {
  const d = t(locale)
  const out = addDays(today, 1)
  const { data } = useLive<{ rooms: { slug: string; left: number }[] }>(`/api/availability/stay?in=${today}&out=${out}`)
  const total = data?.rooms.reduce((s, r) => s + r.left, 0)

  return (
    <div className="card-shadow -mt-10 relative z-10 mx-auto max-w-6xl rounded-3xl bg-white px-5 py-5 sm:px-7">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
          </span>
          <div>
            <p className="label !mb-0">{d.tonight.label}</p>
            <p className="font-serif text-2xl">
              {total === undefined ? '…' : total === 0 ? d.tonight.full : d.tonight.free(total)}
            </p>
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:flex lg:gap-3">
          {rooms.map((r) => {
            const left = data?.rooms.find((x) => x.slug === r.slug)?.left
            const off = left === 0
            return (
              <li key={r.slug}>
                <Link
                  href={
                    off
                      ? `/${locale}/rooms/${r.slug}`
                      : `/${locale}/book?kind=room&item=${r.slug}&in=${today}&out=${out}&guests=${Math.min(2, r.guests)}`
                  }
                  className={`block rounded-2xl border px-3 py-2 text-sm transition hover:border-lagoon ${off ? 'border-ink/10 opacity-50' : 'border-ink/15'}`}
                  title={off ? undefined : d.tonight.book}
                >
                  <span className="block font-semibold leading-tight">{r.name[locale]}</span>
                  <span
                    className={`text-xs ${off ? 'text-ink/70' : (left ?? 9) <= 2 ? 'text-coral-deep' : 'text-lagoon'}`}
                  >
                    {left === undefined ? '…' : d.rooms.left(left)}
                    {!off && left !== undefined && (
                      <span className="text-ink/70">
                        {' '}
                        · <Money usd={nightlyRate(r.price, today)} locale={locale} />
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
