'use client'

import { useState } from 'react'
import { roomBySlug, tourBySlug, type Locale } from '@/lib/catalog'
import { longDate, money } from '@/lib/i18n'
import { todayAtHotel } from '@/lib/dates'
import { ownerText } from '@/lib/dict/owner'
import { accountText } from '@/lib/dict/account'
import { download } from '@/lib/client/session'
import { useApiData } from './useApiData'
import { Empty, Failed, Loading } from './States'
import ChangeBooking from './ChangeBooking'

export type OwnerBooking = {
  id: number
  ref: string
  kind: 'room' | 'tour'
  item: string
  check_in: string | null
  check_out: string | null
  tour_date: string | null
  tour_time: string | null
  guests: number
  name: string
  email: string
  total: number
  status: 'confirmed' | 'cancelled'
  paid: boolean
  payment_status: 'verified' | 'unverified' | null
  demo: boolean
  account: boolean
  created_at: string
}

type Page = { page: number; pageSize: number; total: number; bookings: OwnerBooking[] }

// Every booking, newest first: search, filter, page, export, and change or cancel one.
export default function OwnerBookings({ locale, readOnly }: { locale: Locale; readOnly: boolean }) {
  const o = ownerText[locale]
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [kind, setKind] = useState('')
  const [samples, setSamples] = useState(false)
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const filters = new URLSearchParams({ status, kind, q: search, samples: samples ? '1' : '' })
  const { data, error, loading, reload } = useApiData<Page>(`/api/owner?view=bookings&page=${page}&${filters}`)
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1

  const when = (b: OwnerBooking) =>
    b.kind === 'room'
      ? `${longDate(b.check_in!, locale)} → ${longDate(b.check_out!, locale)}`
      : `${longDate(b.tour_date!, locale)} · ${b.tour_time}`
  const reset = (fn: () => void) => {
    fn()
    setPage(1)
  }

  return (
    <div>
      <form
        className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault()
          reset(() => setSearch(q))
        }}
      >
        <label>
          <span className="label">{o.search}</span>
          <input
            className="field min-h-11"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            maxLength={60}
          />
        </label>
        <label>
          <span className="label">{o.status}</span>
          <select className="field min-h-11" value={status} onChange={(e) => reset(() => setStatus(e.target.value))}>
            <option value="">{o.all}</option>
            <option value="confirmed">{accountText[locale].confirmed}</option>
            <option value="cancelled">{accountText[locale].cancelled}</option>
          </select>
        </label>
        <label>
          <span className="label">{o.kind}</span>
          <select className="field min-h-11" value={kind} onChange={(e) => reset(() => setKind(e.target.value))}>
            <option value="">{o.all}</option>
            <option value="room">{o.rooms}</option>
            <option value="tour">{o.tours}</option>
          </select>
        </label>
        <button
          type="button"
          className="btn btn-line min-h-11"
          onClick={() =>
            download(`/api/owner/export?${filters}`, `marea-bay-bookings-${todayAtHotel()}.csv`).catch(() =>
              setNote(o.errors.server),
            )
          }
        >
          {o.exportCsv}
        </button>
        <label className="flex min-h-11 items-center gap-2 text-sm sm:col-span-4">
          <input
            type="checkbox"
            className="h-5 w-5 accent-[var(--color-lagoon)]"
            checked={samples}
            onChange={(e) => reset(() => setSamples(e.target.checked))}
          />
          {o.samples}
        </label>
      </form>
      {note && (
        <p className="notice notice-success mt-3" role="status">
          {note}
        </p>
      )}
      {error ? (
        <Failed o={o} code={error} retry={reload} />
      ) : !data || loading ? (
        <Loading text={accountText[locale].loading} />
      ) : data.bookings.length === 0 ? (
        <Empty text={o.noBookings} />
      ) : (
        <>
          <p className="mt-4 text-sm text-ink/70">{o.count(data.total)}</p>
          <ul className="mt-2 grid gap-3">
            {data.bookings.map((b) => (
              <li key={b.ref} className="rounded-2xl bg-white p-4 card-shadow">
                <div className="flex flex-wrap items-start justify-between gap-3 text-sm">
                  <div>
                    <p className="font-mono font-bold text-lagoon">
                      {b.ref} {b.demo && <span className="chip chip-neutral ml-1">{o.sample}</span>}
                      {b.account && <span className="chip chip-neutral ml-1">{o.account}</span>}
                    </p>
                    <p className="font-semibold">
                      {b.name} <span className="font-normal text-ink/70">· {b.email}</span>
                    </p>
                    <p className="capitalize">
                      {(b.kind === 'room' ? roomBySlug(b.item) : tourBySlug(b.item))?.name[locale]} · {when(b)}
                    </p>
                    <p className="text-ink/70">
                      {o.guestsShort(b.guests)} · {money(b.total, locale)} ·{' '}
                      {b.paid ? o.paid : b.payment_status === 'unverified' ? o.unverified : o.atHotel}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`chip ${b.status === 'confirmed' ? 'chip-success' : 'chip-neutral'}`}>
                      {b.status === 'confirmed' ? accountText[locale].confirmed : accountText[locale].cancelled}
                    </span>
                    {b.status === 'confirmed' && (
                      <button
                        className="btn btn-line min-h-11 !py-2"
                        aria-expanded={open === b.ref}
                        onClick={() => setOpen(open === b.ref ? null : b.ref)}
                      >
                        {open === b.ref ? o.close : o.change}
                      </button>
                    )}
                  </div>
                </div>
                {open === b.ref && (
                  <ChangeBooking
                    b={b}
                    locale={locale}
                    readOnly={readOnly}
                    onDone={(text) => {
                      setOpen(null)
                      setNote(text)
                      reload()
                    }}
                  />
                )}
              </li>
            ))}
          </ul>
          <nav className="mt-4 flex items-center justify-between gap-3" aria-label={o.page(page, pages)}>
            <button className="btn btn-line min-h-11" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              {o.prev}
            </button>
            <span className="text-sm text-ink/70">{o.page(page, pages)}</span>
            <button className="btn btn-line min-h-11" disabled={page >= pages} onClick={() => setPage(page + 1)}>
              {o.next}
            </button>
          </nav>
        </>
      )}
    </div>
  )
}
