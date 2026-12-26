import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { roomBySlug, rooms } from '@/lib/catalog'
import { todayAtHotel } from '@/lib/dates'
import { isLocale, locales, t } from '@/lib/i18n'
import Scene from '@/components/Scene'
import RoomCalendar from '@/components/RoomCalendar'

export const dynamic = 'force-dynamic'

export function generateStaticParams() {
  return locales.flatMap((locale) => rooms.map((r) => ({ locale, slug: r.slug })))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  const r = roomBySlug(slug)
  return r && isLocale(locale) ? { title: r.name[locale], description: r.blurb[locale] } : {}
}

export default async function RoomPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params
  const room = roomBySlug(slug)
  if (!isLocale(locale) || !room) notFound()
  const d = t(locale)
  return (
    <main>
      <div className="relative h-[46svh] min-h-80 overflow-hidden">
        <Scene
          {...room.scene}
          id={`room-${room.slug}`}
          className="absolute inset-0 h-full w-full"
          label={room.name[locale]}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-shell via-transparent to-transparent" />
      </div>
      <div className="relative mx-auto -mt-24 max-w-6xl px-5">
        <h1 className="font-serif text-5xl sm:text-6xl">{room.name[locale]}</h1>
        <p className="mt-3 max-w-2xl text-lg text-ink/70">{room.blurb[locale]}</p>
        <ul className="mt-5 flex flex-wrap gap-2 text-sm">
          <li className="rounded-full bg-white px-3 py-1.5 card-shadow">{d.rooms.upTo(room.guests)}</li>
          <li className="rounded-full bg-white px-3 py-1.5 card-shadow">{room.beds[locale]}</li>
          <li className="rounded-full bg-white px-3 py-1.5 card-shadow">
            {room.size} {d.rooms.size}
          </li>
          {room.amenities.map((a) => (
            <li key={a.en} className="rounded-full bg-white px-3 py-1.5 card-shadow">
              {a[locale]}
            </li>
          ))}
        </ul>
        <div className="mt-10">
          <RoomCalendar room={room} locale={locale} today={todayAtHotel()} />
        </div>
      </div>
    </main>
  )
}
