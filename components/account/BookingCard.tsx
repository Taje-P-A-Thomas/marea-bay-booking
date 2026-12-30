'use client'

import { roomBySlug, tourBySlug, type Locale } from '@/lib/catalog'
import { longDate, t } from '@/lib/i18n'
import { Money } from '@/components/Currency'

export type GuestBooking = {
  ref: string
  kind: 'room' | 'tour'
  item: string
  check_in: string | null
  check_out: string | null
  tour_date: string | null
  tour_time: string | null
  guests: number
  total: number
  status: string
  paid?: boolean
  payment_status?: 'verified' | 'unverified' | null
}

/** "Fri 12 Mar → Sun 14 Mar" for a stay, "Thu 4 Mar · 09:00" for a trip. */
export function bookingWhen(b: GuestBooking, locale: Locale) {
  return b.kind === 'room'
    ? `${longDate(b.check_in!.slice(0, 10), locale)} → ${longDate(b.check_out!.slice(0, 10), locale)}`
    : `${longDate(b.tour_date!.slice(0, 10), locale)} · ${b.tour_time}`
}

/** One booking: what, when, how many, total, payment and status. Actions go in `children`. */
export default function BookingCard({
  b,
  locale,
  children,
}: {
  b: GuestBooking
  locale: Locale
  children?: React.ReactNode
}) {
  const d = t(locale)
  const item = b.kind === 'room' ? roomBySlug(b.item) : tourBySlug(b.item)
  const confirmed = b.status === 'confirmed'
  return (
    <li className="card-shadow rounded-3xl bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-sm font-bold text-lagoon">{b.ref}</p>
          <h3 className="mt-1 font-serif text-xl">{item?.name[locale] ?? b.item}</h3>
          <p className="capitalize text-ink/70">{bookingWhen(b, locale)}</p>
          <p className="mt-1 text-sm">
            {b.guests} {d.book.guests.toLowerCase()} · <Money usd={b.total} locale={locale} /> ·{' '}
            <span className="text-ink/70">
              {b.paid ? d.pay.paid : b.payment_status === 'unverified' ? d.pay.pending : d.pay.atHotel}
            </span>
          </p>
        </div>
        <span className={`chip ${confirmed ? 'chip-success' : 'chip-neutral'}`}>
          {confirmed ? d.manage.badgeConfirmed : d.manage.badgeCancelled}
        </span>
      </div>
      {children}
    </li>
  )
}
