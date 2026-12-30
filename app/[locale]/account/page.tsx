import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { isLocale } from '@/lib/i18n'
import { accountText } from '@/lib/dict/account'
import AccountPanel from '@/components/account/AccountPanel'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  return { title: accountText[isLocale(locale) ? locale : 'en'].title, robots: { index: false } }
}

export default async function Account({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const a = accountText[locale]
  return (
    <main className="mx-auto max-w-6xl px-5 pt-28">
      <div className="mx-auto mb-8 max-w-xl text-center">
        <h1 className="font-serif text-4xl sm:text-5xl">{a.title}</h1>
        <p className="mt-3 text-ink/70">{a.sub}</p>
      </div>
      <AccountPanel locale={locale} />
    </main>
  )
}
