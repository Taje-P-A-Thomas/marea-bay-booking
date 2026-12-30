'use client'

import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { roomBySlug, tourBySlug, type Locale } from '@/lib/catalog'
import { longDate, money, t } from '@/lib/i18n'
import { Money } from '@/components/Currency'
import { api, useAccount } from '@/lib/client/session'
import { accountText } from '@/lib/dict/account'

type B = {
  ref: string
  kind: 'room' | 'tour'
  item: string
  check_in: string | null
  check_out: string | null
  tour_date: string | null
  tour_time: string | null
  guests: number
  name: string
  total: number
  status: string
  paid?: boolean
  paypal_order_id?: string | null
  payment_status?: 'verified' | 'unverified' | null
}

export default function ManageBooking({ locale }: { locale: Locale }) {
  const d = t(locale)
  const [ref, setRef] = useState('')
  const [email, setEmail] = useState('')
  const [b, setB] = useState<B | null>(null)
  const [err, setErr] = useState('')
  const [asking, setAsking] = useState(false)
  const { account } = useAccount()
  const a = accountText[locale]
  const [saved, setSaved] = useState<'idle' | 'saved' | 'failed'>('idle')

  // Signed in: keep this booking on the account (the server checks the reference and email again).
  async function saveToAccount() {
    try {
      await api('/api/me/bookings', { body: { ref, email } })
      setSaved('saved')
    } catch {
      setSaved('failed')
    }
  }

  useEffect(() => {
    try {
      const last = JSON.parse(sessionStorage.getItem('mb-last') || 'null')
      if (last) {
        setRef(last.ref)
        setEmail(last.email)
      }
    } catch {}
  }, [])

  async function find(e?: React.FormEvent) {
    e?.preventDefault()
    setErr('')
    const r = await fetch('/api/bookings/lookup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ref, email }),
    })
    if (!r.ok) {
      setB(null)
      return setErr(d.manage.notFound)
    }
    setSaved('idle')
    setB((await r.json()).booking)
  }

  async function cancel() {
    const r = await fetch('/api/bookings/cancel', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ref, email }),
    })
    setAsking(false)
    if (r.ok) setB((await r.json()).booking)
    else setErr(d.book.error)
  }

  const item = b ? (b.kind === 'room' ? roomBySlug(b.item) : tourBySlug(b.item)) : null
  const when = b
    ? b.kind === 'room'
      ? `${longDate(b.check_in!.slice(0, 10), locale)} → ${longDate(b.check_out!.slice(0, 10), locale)}`
      : `${longDate(b.tour_date!.slice(0, 10), locale)} · ${b.tour_time}`
    : ''

  return (
    <div className="mx-auto max-w-xl">
      <form onSubmit={find} className="card-shadow grid gap-4 rounded-3xl bg-white p-6">
        <label>
          <span className="label">{d.manage.ref}</span>
          <input
            className="field font-mono uppercase"
            value={ref}
            onChange={(e) => setRef(e.target.value)}
            placeholder="MB-XXXXXX"
            required
          />
        </label>
        <label>
          <span className="label">{d.book.email}</span>
          <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <button className="btn btn-primary">{d.manage.find}</button>
        {err && (
          <p className="text-sm text-[var(--color-alert)]" role="alert">
            {err}
          </p>
        )}
      </form>
      {b && item && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="card-shadow mt-6 rounded-3xl bg-white p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-sm font-bold text-lagoon">{b.ref}</p>
              <h2 className="mt-1 font-serif text-2xl">{item.name[locale]}</h2>
              <p className="capitalize text-ink/70">{when}</p>
              <p className="mt-2 text-sm">
                {b.guests} {d.book.guests.toLowerCase()} · <Money usd={b.total} locale={locale} />
              </p>
              <p className="mt-1 text-sm text-ink/70">
                {b.paid ? d.pay.paid : b.payment_status === 'unverified' ? d.pay.pending : d.pay.atHotel}
                {(b.paid || b.payment_status === 'unverified') && b.paypal_order_id && (
                  <span className="block text-xs">
                    {d.pay.order}: <span className="font-mono">{b.paypal_order_id}</span>
                  </span>
                )}
              </p>
            </div>
            <span className={`chip uppercase ${b.status === 'confirmed' ? 'chip-success' : 'chip-neutral'}`}>
              {b.status === 'confirmed' ? d.manage.badgeConfirmed : d.manage.badgeCancelled}
            </span>
          </div>
          {b.status === 'cancelled' ? (
            <div className="mt-4 text-sm text-ink/70">
              <p>{d.manage.cancelled}</p>
              {b.paid && <p className="mt-1">{d.pay.refunded(money(b.total, locale))}</p>}
            </div>
          ) : asking ? (
            <div className="mt-5">
              {b.paid && (
                <p className="mb-3 rounded-2xl bg-sand p-3 text-sm text-ink/80">
                  {d.pay.refund(money(b.total, locale))}
                </p>
              )}
              <div className="flex gap-3">
                <button className="btn btn-danger" onClick={cancel}>
                  {d.manage.confirmCancel}
                </button>
                <button className="btn btn-line" onClick={() => setAsking(false)}>
                  {d.manage.keep}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5">
              <button className="btn btn-line" onClick={() => setAsking(true)}>
                {d.manage.cancel}
              </button>
              <p className="mt-2 text-xs text-ink/70">{d.manage.cancelNote}</p>
            </div>
          )}
          {account?.role === 'guest' && !account.demo && (
            <div className="mt-4 border-t border-ink/10 pt-4">
              {saved === 'saved' ? (
                <p className="notice notice-success" role="status">
                  {a.savedToAccount}
                </p>
              ) : (
                <button className="btn btn-line min-h-11" onClick={saveToAccount}>
                  {a.saveToAccount}
                </button>
              )}
              {saved === 'failed' && (
                <p className="notice notice-error mt-2" role="alert">
                  {a.errors.server}
                </p>
              )}
            </div>
          )}
        </motion.div>
      )}
    </div>
  )
}
