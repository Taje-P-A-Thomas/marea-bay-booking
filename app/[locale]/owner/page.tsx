import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { isLocale } from '@/lib/i18n'
import { ownerText } from '@/lib/dict/owner'
import OwnerView from '@/components/owner/OwnerView'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  return { title: ownerText[isLocale(locale) ? locale : 'en'].title, robots: { index: false } }
}

export default async function Owner({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const o = ownerText[locale]
  return (
    <main className="mx-auto max-w-6xl px-5 pt-28">
      <h1 className="font-serif text-4xl sm:text-5xl">{o.title}</h1>
      <p className="mb-8 mt-3 text-ink/70">{o.sub}</p>
      <OwnerView locale={locale} />
    </main>
  )
}
