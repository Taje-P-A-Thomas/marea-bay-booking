import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import '../globals.css'
import Header from '@/components/Header'
import { isLocale, locales, t } from '@/lib/i18n'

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
    alternates: { languages: { en: '/en', es: '/es' } },
  }
}

export const viewport: Viewport = { themeColor: '#0b3b3c' }

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const d = t(locale)
  return (
    <html lang={locale}>
      <body className="min-h-screen bg-shell">
        <Header locale={locale} />
        {children}
        <footer className="mt-20 bg-deep px-5 py-12 text-white/80">
          <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="font-serif text-3xl text-white">
                Marea <span className="italic text-coral">Bay</span>
              </p>
              <p className="mt-3 max-w-md text-sm">{d.footer.concept}</p>
            </div>
            <p className="text-sm">{d.footer.built}</p>
          </div>
        </footer>
      </body>
    </html>
  )
}
