'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { Locale } from '@/lib/catalog'
import { ownerText } from '@/lib/dict/owner'
import { accountText } from '@/lib/dict/account'
import { useAccount } from '@/lib/client/session'
import OwnerToday from './OwnerToday'
import OwnerOccupancy from './OwnerOccupancy'
import OwnerBookings from './OwnerBookings'
import OwnerBlocks from './OwnerBlocks'

const TABS = ['today', 'occupancy', 'bookings', 'blocks'] as const
type Tab = (typeof TABS)[number]

// The hotel owner's view, behind sign-in. The server checks the owner role on every call; this
// page only decides what to show.
export default function OwnerView({ locale }: { locale: Locale }) {
  const o = ownerText[locale]
  const { account, status } = useAccount()
  const [tab, setTab] = useState<Tab>('today')

  if (status === 'loading')
    return (
      <p className="text-ink/70" role="status">
        {accountText[locale].loading}
      </p>
    )
  if (status === 'offline') return <p className="notice notice-pending">{o.errors.offline}</p>
  if (!account || account.role !== 'owner')
    return (
      <div className="notice notice-info mx-auto max-w-xl text-center">
        <p>{o.notOwner}</p>
        <Link href={`/${locale}/account`} className="btn btn-primary mt-4">
          {o.goSignIn}
        </Link>
      </div>
    )

  const readOnly = account.demo
  return (
    <div>
      {readOnly && <p className="notice notice-pending mb-5">{o.readOnly}</p>}
      <div role="tablist" aria-label={o.title} className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            id={`tab-${t}`}
            aria-selected={tab === t}
            aria-controls={`panel-${t}`}
            onClick={() => setTab(t)}
            className={`min-h-11 rounded-full px-4 text-sm font-semibold transition ${tab === t ? 'bg-deep text-white' : 'bg-sand text-ink/80 hover:bg-ink/10'}`}
          >
            {o.tabs[t]}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'today' && <OwnerToday locale={locale} />}
        {tab === 'occupancy' && <OwnerOccupancy locale={locale} />}
        {tab === 'bookings' && <OwnerBookings locale={locale} readOnly={readOnly} />}
        {tab === 'blocks' && <OwnerBlocks locale={locale} readOnly={readOnly} />}
      </div>
    </div>
  )
}
