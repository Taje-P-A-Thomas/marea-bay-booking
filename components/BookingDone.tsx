'use client'

import Link from 'next/link'
import { motion } from 'motion/react'
import type { Locale, Room, Tour } from '@/lib/catalog'
import { t } from '@/lib/i18n'
import { accountText } from '@/lib/dict/account'
import type { BookingResult } from '@/lib/bookingRequest'
import { Money } from '@/components/Currency'
import Scene from './Scene'

/** The confirmation after booking: reference, total, how it's paid, and where to find it again. */
export default function BookingDone({
  locale,
  item,
  when,
  done,
  signedIn,
  payNote,
}: {
  locale: Locale
  item: Room | Tour
  when: string
  done: BookingResult
  signedIn: boolean
  payNote: string
}) {
  const d = t(locale)
  const a = accountText[locale]
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      className="card-shadow mx-auto max-w-xl overflow-hidden rounded-3xl bg-white text-center"
    >
      <Scene {...item.scene} id="done" className="h-40 w-full" />
      <div className="p-8">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', delay: 0.2 }}
          className="mx-auto -mt-16 grid h-16 w-16 place-items-center rounded-full bg-lagoon text-3xl text-white ring-8 ring-white"
        >
          ✓
        </motion.div>
        <h2 className="mt-4 font-serif text-3xl">{d.book.done}</h2>
        <p className="mt-2 text-ink/70">
          {item.name[locale]} · {when}
        </p>
        <p className="label mt-6">{d.book.ref}</p>
        <p className="font-mono text-3xl font-bold tracking-widest text-lagoon">{done.ref}</p>
        <p className="mt-2 text-sm text-ink/70">{signedIn ? a.savedToAccount : d.book.saved}</p>
        <p className="mt-4 font-semibold">
          {d.book.total}: <Money usd={done.total} locale={locale} /> ·{' '}
          <span className="font-normal text-ink/70">{payNote}</span>
        </p>
        {(done.paid || done.paymentStatus === 'unverified') && done.paypalOrderId && (
          <p className="mt-1 text-xs text-ink/70">
            {d.pay.order}: <span className="font-mono">{done.paypalOrderId}</span>
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/${locale}/${signedIn ? 'account' : 'manage'}`} className="btn btn-primary">
            {signedIn ? a.myBookings : d.book.manage}
          </Link>
          <Link href={`/${locale}`} className="btn btn-line">
            {d.book.home}
          </Link>
        </div>
      </div>
    </motion.div>
  )
}
