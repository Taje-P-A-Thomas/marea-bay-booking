'use client'

import type { Locale, Room, Tour } from '@/lib/catalog'
import { longDate, t } from '@/lib/i18n'
import type { stayQuote } from '@/lib/pricing'
import { Money, PayInNote } from '@/components/Currency'
import Scene from './Scene'

/** The booking summary beside the steps: what, when, nightly rates, taxes and the total. */
export default function BookingSummary({
  locale,
  item,
  when,
  quote,
  stay,
  note,
}: {
  locale: Locale
  item: Room | Tour
  when: string
  quote: { subtotal: number; taxes: number; total: number }
  stay: ReturnType<typeof stayQuote> | null
  note: string
}) {
  const d = t(locale)
  return (
    <aside className="card-shadow h-fit overflow-hidden rounded-3xl bg-white lg:sticky lg:top-24">
      <Scene {...item.scene} id="sum" className="h-36 w-full" label={item.name[locale]} />
      <div className="p-6 text-sm">
        <p className="font-serif text-xl">{item.name[locale]}</p>
        <p className="mt-1 capitalize text-ink/70">{when}</p>
        <div className="mt-4 space-y-1.5 border-t border-ink/10 pt-4">
          {stay && (
            <details className="text-ink/70">
              <summary className="flex cursor-pointer justify-between">
                <span>{d.book.nightly}</span>
                <span>
                  <Money usd={quote.subtotal} locale={locale} />
                </span>
              </summary>
              <ul className="mt-2 space-y-1 pl-2">
                {stay.nights.map((n) => (
                  <li key={n.date} className="flex justify-between capitalize">
                    <span>{longDate(n.date, locale)}</span>
                    <span>
                      <Money usd={n.rate} locale={locale} />
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}
          {!stay && (
            <p className="flex justify-between">
              <span>{d.book.subtotal}</span>
              <span>
                <Money usd={quote.subtotal} locale={locale} />
              </span>
            </p>
          )}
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
          <PayInNote usd={quote.total} locale={locale} />
        </div>
        <p className="mt-3 text-xs text-ink/70">{note}</p>
      </div>
    </aside>
  )
}
