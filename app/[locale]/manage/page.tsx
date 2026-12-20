import { notFound } from 'next/navigation'
import { isLocale, t } from '@/lib/i18n'
import ManageBooking from '@/components/ManageBooking'

export default async function Manage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const d = t(locale)
  return (
    <main className="mx-auto max-w-6xl px-5 pt-28">
      <div className="mx-auto max-w-xl text-center">
        <h1 className="font-serif text-4xl sm:text-5xl">{d.manage.title}</h1>
        <p className="mt-3 text-ink/70">{d.manage.sub}</p>
      </div>
      <div className="mt-8">
        <ManageBooking locale={locale} />
      </div>
    </main>
  )
}
