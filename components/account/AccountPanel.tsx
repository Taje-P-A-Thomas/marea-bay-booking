'use client'

import Link from 'next/link'
import type { Locale } from '@/lib/catalog'
import { accountText } from '@/lib/dict/account'
import { signOut, useAccount } from '@/lib/client/session'
import AuthForm from './AuthForm'
import MyBookings from './MyBookings'

// The /account page: sign in (or a demo account), then "My bookings".
export default function AccountPanel({ locale }: { locale: Locale }) {
  const a = accountText[locale]
  const { account, status } = useAccount()

  if (status === 'loading')
    return (
      <p className="text-center text-ink/70" role="status">
        {a.loading}
      </p>
    )
  if (!account) return <AuthForm locale={locale} offline={status === 'offline'} />

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-sand p-5">
        <div>
          <p className="font-serif text-2xl">{a.hello(account.name)}</p>
          <p className="text-sm text-ink/70">{account.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {account.role === 'owner' && (
            <Link href={`/${locale}/owner`} className="btn btn-primary min-h-11">
              {a.ownerLink}
            </Link>
          )}
          <button className="btn btn-line min-h-11" onClick={() => signOut()}>
            {a.signOut}
          </button>
        </div>
      </div>
      {account.demo && account.role === 'guest' && <p className="notice notice-pending mt-4">{a.demoBanner}</p>}
      {account.role === 'guest' && (
        <div className="mt-8">
          <MyBookings locale={locale} />
        </div>
      )}
    </div>
  )
}
