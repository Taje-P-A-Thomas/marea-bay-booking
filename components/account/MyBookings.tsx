'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import type { Locale } from '@/lib/catalog'
import { accountText } from '@/lib/dict/account'
import { todayAtHotel } from '@/lib/dates'
import { api, ApiError } from '@/lib/client/session'
import BookingCard, { type GuestBooking } from './BookingCard'

// "My bookings": the account's own bookings from the server, cancel, and add one made signed out.
export default function MyBookings({ locale }: { locale: Locale }) {
  const a = accountText[locale]
  const [list, setList] = useState<GuestBooking[] | null>(null)
  const [loadErr, setLoadErr] = useState('')
  const [asking, setAsking] = useState<string | null>(null)
  const [rowErr, setRowErr] = useState<{ ref: string; msg: string } | null>(null)
  const [ref, setRef] = useState('')
  const [email, setEmail] = useState('')
  const [addMsg, setAddMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const message = (e: unknown) => a.errors[e instanceof ApiError ? e.message : 'server'] ?? a.errors.server

  const load = useCallback(async () => {
    setLoadErr('')
    try {
      setList((await api<{ bookings: GuestBooking[] }>('/api/me/bookings')).bookings)
    } catch (e) {
      setLoadErr(message(e))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `message` only reads this locale's text
  }, [locale])
  useEffect(() => {
    load()
  }, [load])

  async function cancel(bookingRef: string) {
    setRowErr(null)
    try {
      await api('/api/me/bookings/cancel', { body: { ref: bookingRef } })
      setAsking(null)
      await load()
    } catch (e) {
      setRowErr({ ref: bookingRef, msg: message(e) })
    }
  }

  async function add(e: React.FormEvent) {
    e.preventDefault()
    setAddMsg(null)
    setBusy(true)
    try {
      await api('/api/me/bookings', { body: { ref, email } })
      setAddMsg({ ok: true, text: a.added })
      setRef('')
      setEmail('')
      await load()
    } catch (e) {
      setAddMsg({ ok: false, text: message(e) })
    } finally {
      setBusy(false)
    }
  }

  const today = todayAtHotel()
  const upcoming = (list ?? []).filter((b) => b.status === 'confirmed' && (b.check_out ?? b.tour_date ?? '') >= today)
  const rest = (list ?? []).filter((b) => !upcoming.includes(b))
  const canCancel = (b: GuestBooking) => b.status === 'confirmed' && (b.check_in ?? b.tour_date ?? '') > today

  const section = (title: string, rows: GuestBooking[]) =>
    rows.length > 0 && (
      <section className="mt-8">
        <h3 className="label">{title}</h3>
        <ul className="grid gap-4">
          {rows.map((b) => (
            <BookingCard key={b.ref} b={b} locale={locale}>
              {canCancel(b) &&
                (asking === b.ref ? (
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button className="btn btn-danger min-h-11" onClick={() => cancel(b.ref)}>
                      {a.confirmCancel}
                    </button>
                    <button className="btn btn-line min-h-11" onClick={() => setAsking(null)}>
                      {a.keep}
                    </button>
                  </div>
                ) : (
                  <button className="btn btn-line mt-4 min-h-11" onClick={() => setAsking(b.ref)}>
                    {a.cancel}
                  </button>
                ))}
              {rowErr?.ref === b.ref && (
                <p className="notice notice-error mt-3" role="alert">
                  {rowErr.msg}
                </p>
              )}
            </BookingCard>
          ))}
        </ul>
      </section>
    )

  return (
    <div>
      <h2 className="font-serif text-3xl">{a.myBookings}</h2>
      {loadErr ? (
        <div className="notice notice-error mt-4" role="alert">
          {loadErr}{' '}
          <button className="font-semibold underline" onClick={load}>
            {a.retry}
          </button>
        </div>
      ) : list === null ? (
        <p className="mt-4 text-ink/70" role="status">
          {a.loading}
        </p>
      ) : list.length === 0 ? (
        <div className="notice notice-info mt-4">
          {a.empty}{' '}
          <Link href={`/${locale}/stay`} className="font-semibold text-lagoon underline">
            {a.emptyCta}
          </Link>
        </div>
      ) : (
        <>
          {section(a.upcoming, upcoming)}
          {section(a.past, rest)}
        </>
      )}
      <form
        onSubmit={add}
        className="card-shadow mt-10 grid gap-3 rounded-3xl bg-white p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <div className="sm:col-span-3">
          <h3 className="font-semibold">{a.addTitle}</h3>
          <p className="text-sm text-ink/70">{a.addSub}</p>
        </div>
        <label>
          <span className="label">MB-XXXXXX</span>
          <input
            className="field font-mono uppercase"
            value={ref}
            onChange={(e) => setRef(e.target.value)}
            required
            aria-label="Booking reference"
          />
        </label>
        <label>
          <span className="label">{a.email}</span>
          <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <button className="btn btn-line min-h-11" disabled={busy || !ref || !email}>
          {a.addCta}
        </button>
        {addMsg && (
          <p
            className={`notice sm:col-span-3 ${addMsg.ok ? 'notice-success' : 'notice-error'}`}
            role={addMsg.ok ? 'status' : 'alert'}
          >
            {addMsg.text}
          </p>
        )}
      </form>
    </div>
  )
}
