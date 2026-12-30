'use client'

import { useState } from 'react'
import { tourBySlug, type Locale } from '@/lib/catalog'
import { money } from '@/lib/i18n'
import { ownerText } from '@/lib/dict/owner'
import { api, ApiError } from '@/lib/client/session'
import type { OwnerBooking } from './OwnerBookings'

// Change or cancel one booking. The server re-checks availability and re-prices every change.
export default function ChangeBooking({
  b,
  locale,
  readOnly,
  onDone,
}: {
  b: OwnerBooking
  locale: Locale
  readOnly: boolean
  onDone: (note: string) => void
}) {
  const o = ownerText[locale]
  const [checkIn, setCheckIn] = useState(b.check_in ?? '')
  const [checkOut, setCheckOut] = useState(b.check_out ?? '')
  const [date, setDate] = useState(b.tour_date ?? '')
  const [time, setTime] = useState(b.tour_time ?? '')
  const [guests, setGuests] = useState(String(b.guests))
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const message = (e: unknown) => o.errors[e instanceof ApiError ? e.message : 'server'] ?? o.errors.server

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      const changes =
        b.kind === 'room' ? { checkIn, checkOut, guests: Number(guests) } : { date, time, guests: Number(guests) }
      const r = await api<{ modified: { total: number } }>('/api/owner/bookings', {
        body: { action: 'modify', ref: b.ref, ...changes },
      })
      onDone(`${o.saved} ${money(r.modified.total, locale)}.`)
    } catch (e) {
      setErr(message(e))
    } finally {
      setBusy(false)
    }
  }

  async function cancel() {
    setBusy(true)
    setErr('')
    try {
      const r = await api<{ cancelled: { paid: boolean; total: number } }>('/api/owner/bookings', {
        body: { action: 'cancel', ref: b.ref },
      })
      onDone(r.cancelled.paid ? `${o.cancelledOk} ${o.refundNote(money(r.cancelled.total, locale))}` : o.cancelledOk)
    } catch (e) {
      setErr(message(e))
    } finally {
      setBusy(false)
    }
  }

  const tour = b.kind === 'tour' ? tourBySlug(b.item) : null
  return (
    <form onSubmit={save} className="mt-3 grid gap-3 rounded-2xl bg-sand p-4 sm:grid-cols-4 sm:items-end">
      <fieldset disabled={readOnly || busy} className="contents">
        {b.kind === 'room' ? (
          <>
            <label>
              <span className="label">{o.checkIn}</span>
              <input
                type="date"
                className="field min-h-11"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                required
              />
            </label>
            <label>
              <span className="label">{o.checkOut}</span>
              <input
                type="date"
                className="field min-h-11"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                required
              />
            </label>
          </>
        ) : (
          <>
            <label>
              <span className="label">{o.day}</span>
              <input
                type="date"
                className="field min-h-11"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </label>
            <label>
              <span className="label">{o.time}</span>
              <select className="field min-h-11" value={time} onChange={(e) => setTime(e.target.value)}>
                {tour?.times.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </>
        )}
        <label>
          <span className="label">{o.guests}</span>
          <input
            type="number"
            min={1}
            max={12}
            className="field min-h-11"
            value={guests}
            onChange={(e) => setGuests(e.target.value)}
            required
          />
        </label>
        <button className="btn btn-primary min-h-11">{o.save}</button>
      </fieldset>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-4">
        {b.status === 'confirmed' &&
          (asking ? (
            <>
              <button type="button" className="btn btn-danger min-h-11" onClick={cancel} disabled={readOnly || busy}>
                {o.confirmCancel}
              </button>
              <button type="button" className="btn btn-line min-h-11" onClick={() => setAsking(false)}>
                {o.keep}
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-line min-h-11" onClick={() => setAsking(true)} disabled={readOnly}>
              {o.cancel}
            </button>
          ))}
        {readOnly && <span className="text-xs text-ink/70">{o.errors.demo_read_only}</span>}
      </div>
      {err && (
        <p className="notice notice-error sm:col-span-4" role="alert">
          {err}
        </p>
      )}
    </form>
  )
}
