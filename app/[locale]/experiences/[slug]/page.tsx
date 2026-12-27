import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { tourBySlug, tours } from '@/lib/catalog'
import { isISODate, todayAtHotel } from '@/lib/dates'
import { isLocale, locales, t } from '@/lib/i18n'
import Scene from '@/components/Scene'
import TourSlots from '@/components/TourSlots'
import { Money } from '@/components/Currency'

export const dynamic = 'force-dynamic'

export function generateStaticParams() {
  return locales.flatMap((locale) => tours.map((x) => ({ locale, slug: x.slug })))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  const x = tourBySlug(slug)
  return x && isLocale(locale) ? { title: x.name[locale], description: x.blurb[locale] } : {}
}

export default async function TourPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const { locale, slug } = await params
  const { from } = await searchParams
  const tour = tourBySlug(slug)
  if (!isLocale(locale) || !tour) notFound()
  const d = t(locale)
  return (
    <main>
      <div className="relative h-[42svh] min-h-72 overflow-hidden">
        <Scene
          {...tour.scene}
          id={`tour-${tour.slug}`}
          className="absolute inset-0 h-full w-full"
          label={tour.name[locale]}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-shell via-transparent to-transparent" />
      </div>
      <div className="relative mx-auto -mt-20 max-w-6xl px-5">
        <h1 className="font-serif text-5xl">{tour.name[locale]}</h1>
        <p className="mt-3 max-w-2xl text-lg text-ink/70">{tour.blurb[locale]}</p>
        <ul className="mt-5 flex flex-wrap gap-2 text-sm">
          <li className="rounded-full bg-white px-3 py-1.5 card-shadow">{d.tours.hours(tour.hours)}</li>
          <li className="rounded-full bg-white px-3 py-1.5 card-shadow">
            <Money usd={tour.price} locale={locale} /> {d.tours.perPerson}
          </li>
          <li className="rounded-full bg-white px-3 py-1.5 card-shadow">
            {d.tours.level}: {tour.level[locale]}
          </li>
        </ul>
        <div className="mt-10">
          <TourSlots tour={tour} locale={locale} today={todayAtHotel()} start={isISODate(from) ? from : undefined} />
        </div>
      </div>
    </main>
  )
}
