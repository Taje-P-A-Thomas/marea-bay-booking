'use client'

import { useState } from 'react'
import { roomBySlug, rooms, type Locale } from '@/lib/catalog'
import { addDays, todayAtHotel } from '@/lib/dates'
import { longDate } from '@/lib/i18n'
import { ownerText } from '@/lib/dict/owner'
import { accountText } from '@/lib/dict/account'
import { api, ApiError } from '@/lib/client/session'
import { useApiData } from './useApiData'
import { Empty, Failed, Loading } from './States'

type Block = {
  id: number
  item: string
  start_date: string
  end_date: string
  units: number
  reason: string
  demo: boolean
}

// Rooms out of sale: they show as taken in every calendar until they're put back.
export default function OwnerBlocks({ locale, readOnly }: { locale: Locale; readOnly: boolean }) {
  const o = ownerText[locale]
  const { data, error, loading, reload } = useApiData<{ blocks: Block[] }>('/api/owner/blocks')
  const today = todayAtHotel()
  const [item, setItem] = useState(rooms[0].slug)
  const [start, setStart] = useState(addDays(today, 1))
  const [end, setEnd] = useState(addDays(today, 3))
  const [units, setUnits] = useState('1')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const message = (e: unknown) => o.errors[e instanceof ApiError ? e.message : 'server'] ?? o.errors.server

  async function create(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    try {
      await api('/api/owner/blocks', { body: { item, start, end, units: Number(units), reason } })
      setMsg({ ok: true, text: o.blockedOk })
      setReason('')
      await reload()
    } catch (e) {
      setMsg({ ok: false, text: message(e) })
    } finally {
      setBusy(false)
    }
  }

  async function remove(id: number) {
    setMsg(null)
    try {
      await api(`/api/owner/blocks?id=${id}`, { method: 'DELETE' })
      await reload()
    } catch (e) {
      setMsg({ ok: false, text: message(e) })
    }
  }

  return (
    <div>
      <form onSubmit={create} className="grid gap-3 rounded-3xl bg-white p-5 card-shadow sm:grid-cols-3 sm:items-end">
        <h3 className="font-semibold sm:col-span-3">{o.addBlock}</h3>
        <fieldset disabled={readOnly || busy} className="contents">
          <label>
            <span className="label">{o.room}</span>
            <select className="field min-h-11" value={item} onChange={(e) => setItem(e.target.value)}>
              {rooms.map((r) => (
                <option key={r.slug} value={r.slug}>
                  {r.name[locale]} ({r.units})
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">{o.firstNight}</span>
            <input
              type="date"
              className="field min-h-11"
              min={today}
              value={start}
              onChange={(e) => setStart(e.target.value)}
              required
            />
          </label>
          <label>
            <span className="label">{o.blockEnd}</span>
            <input
              type="date"
              className="field min-h-11"
              min={start}
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              required
            />
          </label>
          <label>
            <span className="label">{o.units}</span>
            <input
              type="number"
              className="field min-h-11"
              min={1}
              max={roomBySlug(item)?.units}
              value={units}
              onChange={(e) => setUnits(e.target.value)}
              required
            />
          </label>
          <label>
            <span className="label">{o.reason}</span>
            <input
              className="field min-h-11"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={80}
              placeholder={o.reasonHint}
            />
          </label>
          <button className="btn btn-primary min-h-11">{o.block}</button>
        </fieldset>
        {readOnly && <p className="text-xs text-ink/70 sm:col-span-3">{o.errors.demo_read_only}</p>}
        {msg && (
          <p
            className={`notice sm:col-span-3 ${msg.ok ? 'notice-success' : 'notice-error'}`}
            role={msg.ok ? 'status' : 'alert'}
          >
            {msg.text}
          </p>
        )}
      </form>
      {error ? (
        <Failed o={o} code={error} retry={reload} />
      ) : !data || loading ? (
        <Loading text={accountText[locale].loading} />
      ) : data.blocks.length === 0 ? (
        <Empty text={o.noBlocks} />
      ) : (
        <ul className="mt-5 grid gap-3">
          {data.blocks.map((b) => (
            <li
              key={b.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 text-sm card-shadow"
            >
              <span>
                <span className="chip chip-pending mr-2">{`${b.units} × ${o.blocked.toLowerCase()}`}</span>
                <span className="font-semibold">{roomBySlug(b.item)?.name[locale]}</span>
                <span className="block capitalize text-ink/70">
                  {longDate(b.start_date, locale)} → {longDate(b.end_date, locale)}
                  {b.reason && ` · ${b.reason}`} {b.demo && `(${o.sample})`}
                </span>
              </span>
              <button className="btn btn-line min-h-11" onClick={() => remove(b.id)} disabled={readOnly}>
                {o.unblock}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
