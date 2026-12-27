import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import '../globals.css'
import Header from '@/components/Header'
import { isLocale, locales, ogLocale, t } from '@/lib/i18n'

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const l = isLocale(locale) ? locale : 'en'
  const d = t(l)
  return {
    title: { default: `Marea Bay — ${d.hero.title}`, template: '%s · Marea Bay' },
    description: d.hero.sub,
    metadataBase: new URL('https://marea-bay-booking.vercel.app'),
    openGraph: {
      title: `Marea Bay — ${d.hero.title}`,
      description: d.hero.sub,
      images: ['/og.jpg'],
      locale: ogLocale[l],
      alternateLocale: locales.filter((x) => x !== l).map((x) => ogLocale[x]),
      type: 'website',
    },
    twitter: { card: 'summary_large_image', images: ['/og.jpg'] },
    alternates: { languages: { en: '/en', es: '/es', fr: '/fr', 'x-default': '/en' } },
  }
}

export const viewport: Viewport = { themeColor: '#0b3b3c' }

export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const d = t(locale)
  return (
    <html lang={locale}>
      <body className="min-h-screen bg-shell">
        <Header locale={locale} />
        {children}
        <footer className="mt-20 bg-deep py-12 text-white/80">
          <div className="mx-auto flex max-w-6xl px-5 flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="font-serif text-3xl text-white">
                Marea <span className="italic text-coral">Bay</span>
              </p>
              <p className="mt-3 max-w-md text-sm">{d.footer.concept}</p>
            </div>
            <div className="text-sm md:text-right">
              <nav className="mb-3 flex flex-wrap gap-x-5 gap-y-2 md:justify-end" aria-label="Footer">
                <a href={`/${locale}#rooms`} className="hover:text-white">
                  {d.nav.stay}
                </a>
                <a href={`/${locale}#experiences`} className="hover:text-white">
                  {d.nav.experiences}
                </a>
                <a href={`/${locale}#faq`} className="hover:text-white">
                  {d.faq.title}
                </a>
                <a href={`/${locale}/manage`} className="hover:text-white">
                  {d.nav.manage}
                </a>
              </nav>
              <p>{d.footer.built}</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  )
}
