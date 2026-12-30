'use client'

import { useState } from 'react'
import { rooms, type Locale } from '@/lib/catalog'
import { todayAtHotel } from '@/lib/dates'
import { longDate } from '@/lib/i18n'
import { ownerText } from '@/lib/dict/owner'
import { accountText } from '@/lib/dict/account'
import { useApiData } from './useApiData'
import { Failed, Loading } from './States'

type Occ = {
  from: string
  averagePercent: number
  nights: {
    day: string
    percent: number
    booked: number
    blocked: number
    cells: { slug: string; units: number; booked: number; blocked: number; free: number }[]
  }[]
}

// Occupancy per night for 14 nights: a bar per night and booked / blocked / free per room type.
export default function OwnerOccupancy({ locale }: { locale: Locale }) {
  const o = ownerText[locale]
  const [from, setFrom] = useState(todayAtHotel())
  const { data, error, loading, reload } = useApiData<Occ>(`/api/owner?view=occupancy&from=${from}&days=14`)

  return (
    <div>
      <label className="inline-block">
        <span className="label">{o.from}</span>
        <input
          type="date"
          className="field min-h-11"
          value={from}
          onChange={(e) => e.target.value && setFrom(e.target.value)}
        />
      </label>
      {error ? (
        <Failed o={o} code={error} retry={reload} />
      ) : !data || loading ? (
        <Loading text={accountText[locale].loading} />
      ) : (
        <>
          <p className="notice notice-info mt-5 font-semibold">{o.average(data.averagePercent)}</p>
          <div className="mt-5 overflow-x-auto rounded-3xl bg-white p-4 card-shadow">
            <table className="w-full min-w-[640px] text-sm">
              <caption className="sr-only">{o.tabs.occupancy}</caption>
              <thead>
                <tr className="text-left text-ink/70">
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    {o.date}
                  </th>
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    %
                  </th>
                  {rooms.map((r) => (
                    <th key={r.slug} scope="col" className="py-2 pr-3 font-semibold">
                      {r.name[locale]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {data.nights.map((n) => (
                  <tr key={n.day}>
                    <th scope="row" className="py-2 pr-3 text-left font-medium capitalize">
                      {longDate(n.day, locale)}
                    </th>
                    <td className="py-2 pr-3">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-16 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
                          <span className="block h-full bg-lagoon" style={{ width: `${n.percent}%` }} />
                        </span>
                        {n.percent}%
                      </span>
                    </td>
                    {n.cells.map((c) => (
                      <td key={c.slug} className="py-2 pr-3">
                        <span className="font-semibold">{c.booked}</span>/{c.units}
                        {c.blocked > 0 && (
                          <span className="chip chip-pending ml-1">{`${c.blocked} ${o.blocked.toLowerCase()}`}</span>
                        )}
                        {c.free === 0 && c.blocked === 0 && <span className="sr-only">{o.free}: 0</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-ink/70">
            {o.booked} / {o.rooms}
          </p>
        </>
      )}
    </div>
  )
}
