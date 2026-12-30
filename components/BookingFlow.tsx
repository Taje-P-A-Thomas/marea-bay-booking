'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { roomBySlug, tourBySlug, type Locale } from '@/lib/catalog'
import { longDate, t } from '@/lib/i18n'
import { stayQuote, tourQuote } from '@/lib/pricing'
import BookingDone from './BookingDone'
import BookingSummary from './BookingSummary'
import PayPalButtons, { paypalEnabled } from './PayPalButtons'
import { availabilityUrl, bookingBody, hasRoomFor, postBooking, type BookingParams } from '@/lib/bookingRequest'
import { getToken, useAccount } from '@/lib/client/session'
import { accountText } from '@/lib/dict/account'

export type { BookingParams }

export default function BookingFlow({ locale, p }: { locale: Locale; p: BookingParams }) {
  const d = t(locale)
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [state, setState] = useState<
    'idle' | 'sending' | 'sold' | 'error' | 'payError' | 'payCancelled' | 'paidSold' | 'paidError'
  >('idle')
  const [done, setDone] = useState<{
    ref: string
    total: number
    paid?: boolean
    paymentStatus?: 'verified' | 'unverified' | null
    paypalOrderId?: string | null
  } | null>(null)
  const [method, setMethod] = useState<'hotel' | 'paypal'>('hotel')
  const [paidOrder, setPaidOrder] = useState<string | null>(null)
  // Signed in: the details start from the account and the booking joins it. The shared demo guest
  // books under its sample name and email (the server sets them), so the fields are fixed.
  const { account } = useAccount()
  const a = accountText[locale]
  const demoGuest = account?.demo === true && account.role === 'guest'
  useEffect(() => {
    if (!account || account.role !== 'guest') return
    if (account.demo) {
      setName(account.name)
      setEmail(account.email)
    } else {
      setName((n) => n || account.name)
      setEmail((e) => e || account.email)
    }
  }, [account])

  // Keep the booking in progress (step, details, way to pay, a PayPal payment
  // already made, or the confirmation) for this tab, so switching EN/ES, which
  // loads the page in the other language, carries on where the guest was.
  const draftKey = `mb-draft:${JSON.stringify(p)}`
  const restored = useRef(false)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(draftKey)
      if (raw) {
        const v = JSON.parse(raw)
        if (typeof v.name === 'string') setName(v.name)
        if (typeof v.email === 'string') setEmail(v.email)
        if (v.method === 'hotel' || v.method === 'paypal') setMethod(v.method)
        if (typeof v.paidOrder === 'string') setPaidOrder(v.paidOrder)
        if (v.state === 'paidSold' || v.state === 'paidError') setState(v.state)
        if (v.done && typeof v.done.ref === 'string') setDone(v.done)
        if (v.step === 0 || v.step === 1 || v.step === 2) setStep(v.step)
      }
    } catch {}
    restored.current = true
  }, [draftKey])
  useEffect(() => {
    if (!restored.current) return
    try {
      sessionStorage.setItem(
        draftKey,
        JSON.stringify({
          step,
          name,
          email,
          method,
          paidOrder,
          done,
          state: state === 'paidSold' || state === 'paidError' ? state : undefined,
        }),
      )
    } catch {}
  }, [draftKey, step, name, email, method, paidOrder, done, state])

  const room = p.kind === 'room' ? roomBySlug(p.item)! : null
  const tour = p.kind === 'tour' ? tourBySlug(p.item)! : null
  const item = (room || tour)!
  const stay = p.kind === 'room' ? stayQuote(room!.price, p.in, p.out) : null
  const quote = stay ?? tourQuote(tour!.price, p.guests)
  const when =
    p.kind === 'room'
      ? `${longDate(p.in, locale)} → ${longDate(p.out, locale)}`
      : `${longDate(p.date, locale)} · ${p.time}`
  const detailsOk = name.trim().length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

  // Same booking call for both ways to pay; a PayPal order id marks it as paid.
  async function confirm(paypalOrderId?: string) {
    setState('sending')
    const body = bookingBody(p, { name, email, locale }, paypalOrderId)
    try {
      const out = await postBooking(body, fetch, getToken())
      if (out.status === 'sold') return setState(paypalOrderId ? 'paidSold' : 'sold')
      if (out.status === 'error') return setState(paypalOrderId ? 'paidError' : 'error')
      const res = out.booking
      sessionStorage.setItem('mb-last', JSON.stringify({ ref: res.ref, email }))
      setDone(res)
      setState('idle')
    } catch {
      setState(paypalOrderId ? 'paidError' : 'error')
    }
  }

  // Check the spot is still free before PayPal takes a (sandbox) payment.
  async function stillFree() {
    setState('idle')
    try {
      const r = await fetch(availabilityUrl(p), { cache: 'no-store' })
      if (!r.ok) return true // let the booking itself decide
      const j = await r.json()
      if (!hasRoomFor(p, j)) {
        setState('sold')
        return false
      }
      return true
    } catch {
      return true
    }
  }

  async function paid(orderId: string) {
    setPaidOrder(orderId)
    await confirm(orderId)
  }

  const payNote = (on: boolean, status?: string | null) =>
    on ? d.pay.paid : status === 'unverified' ? d.pay.pending : d.book.payAtHotel

  if (done)
    return (
      <BookingDone
        locale={locale}
        item={item}
        when={when}
        done={done}
        signedIn={account?.role === 'guest'}
        payNote={payNote(Boolean(done.paid), done.paymentStatus)}
      />
    )
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="card-shadow rounded-3xl bg-white p-6 sm:p-8">
        <ol className="mb-8 flex items-center gap-2" aria-label="Steps">
          {d.book.steps.map((s, i) => (
            <li key={s} className="flex flex-1 items-center gap-2">
              <span
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold transition ${i <= step ? 'bg-lagoon text-white' : 'bg-sand text-ink/70'}`}
              >
                {i + 1}
              </span>
              <span className={`hidden text-sm sm:block ${i === step ? 'font-semibold' : 'text-ink/70'}`}>{s}</span>
              {i < 2 && <span className={`h-px flex-1 ${i < step ? 'bg-lagoon' : 'bg-ink/10'}`} />}
            </li>
          ))}
        </ol>
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.25 }}
          >
            {step === 0 && (
              <div>
                <h2 className="font-serif text-3xl">{item.name[locale]}</h2>
                <p className="mt-2 text-ink/70">{item.blurb[locale]}</p>
                <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-2xl bg-sand p-4">
                    <dt className="label">
                      {p.kind === 'room' ? `${d.search.checkIn} → ${d.search.checkOut}` : d.tours.pick}
                    </dt>
                    <dd className="font-semibold capitalize">{when}</dd>
                  </div>
                  <div className="rounded-2xl bg-sand p-4">
                    <dt className="label">{d.book.guests}</dt>
                    <dd className="font-semibold">{p.guests}</dd>
                  </div>
                </dl>
                <button className="btn btn-primary mt-8" onClick={() => setStep(1)}>
                  {d.book.continue}
                </button>
              </div>
            )}
            {step === 1 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (detailsOk) setStep(2)
                }}
              >
                <p className="notice notice-pending mb-5">{paypalEnabled ? d.pay.demo : d.book.demo}</p>
                {account?.role === 'guest' && (
                  <p className="notice notice-info mb-5">{demoGuest ? a.demoBooking : a.bookingAs(account.name)}</p>
                )}
                <label className="block">
                  <span className="label">{d.book.name}</span>
                  <input
                    className="field"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    readOnly={demoGuest}
                    autoComplete="off"
                    required
                    minLength={2}
                    maxLength={80}
                    placeholder="Alex Sample"
                  />
                </label>
                <label className="mt-4 block">
                  <span className="label">{d.book.email}</span>
                  <input
                    className="field"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    readOnly={demoGuest}
                    autoComplete="off"
                    required
                    maxLength={120}
                    placeholder="alex@example.com"
                  />
                </label>
                <div className="mt-8 flex gap-3">
                  <button type="button" className="btn btn-line" onClick={() => setStep(0)}>
                    {d.book.back}
                  </button>
                  <button className="btn btn-primary" disabled={!detailsOk}>
                    {d.book.continue}
                  </button>
                </div>
              </form>
            )}
            {step === 2 && (
              <div>
                <h2 className="font-serif text-2xl">{d.book.summary}</h2>
                <dl className="mt-4 divide-y divide-ink/10 text-sm">
                  <div className="flex justify-between py-3">
                    <dt className="text-ink/70">{item.name[locale]}</dt>
                    <dd className="font-semibold capitalize">{when}</dd>
                  </div>
                  <div className="flex justify-between py-3">
                    <dt className="text-ink/70">{d.book.guests}</dt>
                    <dd className="font-semibold">{p.guests}</dd>
                  </div>
                  <div className="flex justify-between py-3">
                    <dt className="text-ink/70">{d.book.name}</dt>
                    <dd className="font-semibold">{name}</dd>
                  </div>
                  <div className="flex justify-between py-3">
                    <dt className="text-ink/70">{d.book.email}</dt>
                    <dd className="font-semibold">{email}</dd>
                  </div>
                </dl>
                {paypalEnabled ? (
                  <fieldset className="mt-6" disabled={state === 'sending' || paidOrder !== null}>
                    <legend className="label">{d.pay.title}</legend>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {(['hotel', 'paypal'] as const).map((m) => (
                        <label
                          key={m}
                          className={`flex cursor-pointer gap-3 rounded-2xl border p-4 text-sm transition ${method === m ? 'border-lagoon bg-lagoon/5 ring-1 ring-lagoon' : 'border-ink/15 hover:bg-ink/5'}`}
                        >
                          <input
                            type="radio"
                            name="payment"
                            value={m}
                            checked={method === m}
                            onChange={() => {
                              setMethod(m)
                              setState('idle')
                            }}
                            className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-lagoon)]"
                          />
                          <span>
                            <span className="block font-semibold">{m === 'hotel' ? d.pay.atHotel : d.pay.paypal}</span>
                            <span className="mt-0.5 block text-xs text-ink/70">
                              {m === 'hotel' ? d.pay.atHotelNote : d.pay.paypalNote}
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ) : (
                  <p className="mt-4 text-xs text-ink/70">{d.pay.sandboxNote}</p>
                )}
                {state === 'sold' && <p className="notice notice-pending mt-4">{d.book.soldOut}</p>}
                {state === 'error' && <p className="notice notice-error mt-4">{d.book.error}</p>}
                {state === 'payError' && <p className="notice notice-error mt-4">{d.pay.error}</p>}
                {state === 'payCancelled' && (
                  <p className="mt-4 rounded-2xl bg-sand p-3 text-sm text-ink/80">{d.pay.cancelled}</p>
                )}
                {(state === 'paidSold' || state === 'paidError') && (
                  <p className="notice notice-error mt-4">
                    {state === 'paidSold' ? d.pay.paidSoldOut : d.pay.paidError}
                    {paidOrder && (
                      <span className="mt-1 block text-xs">
                        {d.pay.order}: <span className="font-mono">{paidOrder}</span>
                      </span>
                    )}
                  </p>
                )}
                {state === 'paidError' && paidOrder && (
                  <button className="btn btn-primary mt-3" onClick={() => confirm(paidOrder)}>
                    {d.pay.retry}
                  </button>
                )}
                {state === 'paidSold' && (
                  <Link href={`/${locale}`} className="btn btn-primary mt-3">
                    {d.book.home}
                  </Link>
                )}
                {paypalEnabled && method === 'paypal' ? (
                  <div className="mt-6">
                    {paidOrder === null && state !== 'sold' && (
                      <PayPalButtons
                        amount={quote.total}
                        description={`Marea Bay · ${item.name.en} · ${p.kind === 'room' ? `${p.in} → ${p.out}` : `${p.date} ${p.time}`}`}
                        beforeCreate={stillFree}
                        onPaid={paid}
                        onError={() => setState('payError')}
                        onCancel={() => setState('payCancelled')}
                        loadingText={d.pay.loading}
                        failedText={d.pay.failed}
                      />
                    )}
                    {state === 'sending' && (
                      <p className="py-2 text-sm text-ink/70" role="status">
                        …
                      </p>
                    )}
                    {paidOrder === null && (
                      <button className="btn btn-line mt-3" onClick={() => setStep(1)} disabled={state === 'sending'}>
                        {d.book.back}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="mt-8 flex gap-3">
                    <button className="btn btn-line" onClick={() => setStep(1)}>
                      {d.book.back}
                    </button>
                    <button
                      className="btn btn-primary"
                      onClick={() => confirm()}
                      disabled={state === 'sending' || state === 'sold'}
                    >
                      {state === 'sending' ? '…' : d.book.confirm}
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <BookingSummary
        locale={locale}
        item={item}
        when={when}
        quote={quote}
        stay={stay}
        note={
          !paypalEnabled
            ? d.book.payAtHotel
            : step < 2
              ? d.pay.choice
              : method === 'paypal'
                ? d.pay.paypal
                : d.book.payAtHotel
        }
      />
    </div>
  )
}
