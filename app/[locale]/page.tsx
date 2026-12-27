import Link from 'next/link'
import { notFound } from 'next/navigation'
import { rooms, tours } from '@/lib/catalog'
import { todayAtHotel } from '@/lib/dates'
import { isLocale, t } from '@/lib/i18n'
import Scene from '@/components/Scene'
import SearchBar from '@/components/SearchBar'
import Reveal from '@/components/Reveal'
import TonightStrip from '@/components/TonightStrip'
import { Amenities, Faq, Stats, Where } from '@/components/HomeExtras'
import { Money } from '@/components/Currency'

export const dynamic = 'force-dynamic'

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const d = t(locale)
  const today = todayAtHotel()
  return (
    <main>
      <section className="relative flex min-h-[92svh] items-end overflow-hidden pb-14 pt-28 text-white">
        <Scene
          sky={['#fdba74', '#6d28d9']}
          sea="#0b3b3c"
          sun="#fde68a"
          palms={5}
          id="hero"
          className="absolute inset-0 h-full w-full"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-deep/90 via-deep/30 to-transparent" />
        <div className="relative mx-auto w-full max-w-6xl px-5">
          <Reveal>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/80">{d.hero.eyebrow}</p>
            <h1 className="mt-3 max-w-3xl font-serif text-5xl leading-[1.02] sm:text-6xl md:text-7xl">
              {d.hero.title}
            </h1>
            <p className="mt-5 max-w-xl text-lg text-white/85">{d.hero.sub}</p>
          </Reveal>
          <Reveal delay={0.15} className="mt-8 max-w-4xl">
            <SearchBar locale={locale} today={today} />
          </Reveal>
        </div>
      </section>

      <div className="px-5">
        <TonightStrip locale={locale} today={today} />
      </div>
      <Stats locale={locale} />

      <section id="rooms" className="cv-auto mx-auto max-w-6xl scroll-mt-20 px-5 pt-20">
        <Reveal>
          <h2 className="font-serif text-4xl sm:text-5xl">{d.rooms.title}</h2>
          <p className="mt-3 max-w-xl text-ink/70">{d.rooms.sub}</p>
        </Reveal>
        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          {rooms.map((r, i) => (
            <Reveal key={r.slug} delay={i * 0.08}>
              <Link
                href={`/${locale}/rooms/${r.slug}`}
                className="card-shadow group block overflow-hidden rounded-3xl bg-white"
              >
                <div className="overflow-hidden">
                  <Scene
                    {...r.scene}
                    id={r.slug}
                    className="h-56 w-full transition duration-700 group-hover:scale-105"
                    label={r.name[locale]}
                  />
                </div>
                <div className="flex items-end justify-between gap-4 p-5">
                  <div>
                    <h3 className="font-serif text-2xl">{r.name[locale]}</h3>
                    <p className="mt-1 text-sm text-ink/70">
                      {d.rooms.upTo(r.guests)} · {r.size} {d.rooms.size}
                    </p>
                  </div>
                  <p className="shrink-0 text-right text-sm text-ink/70">
                    {d.rooms.from}{' '}
                    <span className="block font-serif text-2xl text-ink">
                      <Money usd={r.price} locale={locale} />
                    </span>
                    / {d.rooms.night}
                  </p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <Amenities locale={locale} />

      <section id="experiences" className="cv-auto mx-auto max-w-6xl scroll-mt-20 px-5 pt-24">
        <Reveal>
          <h2 className="font-serif text-4xl sm:text-5xl">{d.tours.title}</h2>
          <p className="mt-3 max-w-xl text-ink/70">{d.tours.sub}</p>
        </Reveal>
        <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {tours.map((x, i) => (
            <Reveal key={x.slug} delay={i * 0.06}>
              <Link
                href={`/${locale}/experiences/${x.slug}`}
                className="card-shadow group block h-full overflow-hidden rounded-3xl bg-white"
              >
                <div className="overflow-hidden">
                  <Scene
                    {...x.scene}
                    id={x.slug}
                    className="h-28 w-full transition duration-700 group-hover:scale-105 sm:h-40"
                    label={x.name[locale]}
                  />
                </div>
                <div className="p-4 sm:p-5">
                  <h3 className="font-serif text-lg leading-tight sm:text-xl">{x.name[locale]}</h3>
                  <p className="mt-2 text-sm text-ink/70">
                    {d.tours.hours(x.hours)} · <Money usd={x.price} locale={locale} /> {d.tours.perPerson}
                  </p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <Where locale={locale} />
      <Faq locale={locale} />
    </main>
  )
}
