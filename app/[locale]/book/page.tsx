import Link from 'next/link'
import { notFound } from 'next/navigation'
import { roomBySlug, tourBySlug } from '@/lib/catalog'
import { isLocale, t } from '@/lib/i18n'
import { validStay, validTourSlot } from '@/lib/validate'
import BookingFlow, { type BookingParams } from '@/components/BookingFlow'

export const dynamic = 'force-dynamic'

export default async function Book({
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
  const guests = Number(sp.guests) || 1
  let p: BookingParams | null = null
  if (
    sp.kind === 'room' &&
    sp.item &&
    roomBySlug(sp.item) &&
    !validStay(sp.in, sp.out) &&
    guests >= 1 &&
    guests <= roomBySlug(sp.item)!.guests
  ) {
    p = { kind: 'room', item: sp.item, in: sp.in!, out: sp.out!, guests }
  } else if (
    sp.kind === 'tour' &&
    sp.item &&
    tourBySlug(sp.item) &&
    !validTourSlot(sp.item, sp.date, sp.time) &&
    guests >= 1 &&
    guests <= 8
  ) {
    p = { kind: 'tour', item: sp.item, date: sp.date!, time: sp.time!, guests }
  }
  return (
    <main className="mx-auto max-w-6xl px-5 pt-28">
      {p ? (
        <BookingFlow locale={locale} p={p} />
      ) : (
        <div className="py-20 text-center">
          <p className="text-lg">{d.book.missing}</p>
          <Link href={`/${locale}`} className="btn btn-coral mt-6">
            {d.book.home}
          </Link>
        </div>
      )}
    </main>
  )
}
