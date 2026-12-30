'use client'

import { useState } from 'react'
import { roomBySlug, tourBySlug, type Locale } from '@/lib/catalog'
import { todayAtHotel } from '@/lib/dates'
import { ownerText } from '@/lib/dict/owner'
import { accountText } from '@/lib/dict/account'
import { useApiData } from './useApiData'
import { Empty, Failed, Loading } from './States'
import type { OwnerBooking } from './OwnerBookings'

type Day = {
  date: string
  arrivals: OwnerBooking[]
  departures: OwnerBooking[]
  inHouse: { stays: number; guests: number }
  trips: { item: string; time: string; bookings: number; guests: number }[]
}

// The front desk's day: who arrives, who leaves, how full the hotel is, and the day's trips.
export default function OwnerToday({ locale }: { locale: Locale }) {
  const o = ownerText[locale]
  const [date, setDate] = useState(todayAtHotel())
  const { data, error, loading, reload } = useApiData<Day>(`/api/owner?view=day&date=${date}`)

  const people = (rows: OwnerBooking[], title: string) => (
    <section className="rounded-3xl bg-white p-5 card-shadow">
      <h3 className="label">
        {title} · {rows.length}
      </h3>
      {rows.length === 0 ? (
        <p className="text-sm text-ink/70">{o.none}</p>
      ) : (
        <ul className="divide-y divide-ink/10 text-sm">
          {rows.map((r) => (
            <li key={r.ref} className="flex justify-between gap-3 py-2">
              <span>
                <span className="font-semibold">{r.name}</span>
                <span className="block text-ink/70">{roomBySlug(r.item)?.name[locale]}</span>
              </span>
              <span className="text-right text-ink/70">
                <span className="font-mono">{r.ref}</span>
                <span className="block">{o.guestsShort(r.guests)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )

  return (
    <div>
      <label className="inline-block">
        <span className="label">{o.date}</span>
        <input
          type="date"
          className="field min-h-11"
          value={date}
          onChange={(e) => e.target.value && setDate(e.target.value)}
        />
      </label>
      {error ? (
        <Failed o={o} code={error} retry={reload} />
      ) : !data || loading ? (
        <Loading text={accountText[locale].loading} />
      ) : (
        <>
          <p className="notice notice-info mt-5 font-semibold">{o.inHouse(data.inHouse.stays, data.inHouse.guests)}</p>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {people(data.arrivals, o.arrivals)}
            {people(data.departures, o.departures)}
          </div>
          <h3 className="label mt-6">{o.trips}</h3>
          {data.trips.length === 0 ? (
            <Empty text={o.none} />
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {data.trips.map((t) => (
                <li key={t.item + t.time} className="rounded-2xl bg-white p-4 text-sm card-shadow">
                  <span className="font-semibold">
                    {t.time} · {tourBySlug(t.item)?.name[locale]}
                  </span>
                  <span className="block text-ink/70">
                    {o.guestsShort(t.guests)} / {tourBySlug(t.item)?.seats}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}
