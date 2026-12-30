'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { Locale } from '@/lib/catalog'
import { addDays, nightsBetween } from '@/lib/dates'
import { t } from '@/lib/i18n'

export default function SearchBar({
  locale,
  today,
  initial,
}: {
  locale: Locale
  today: string
  initial?: { in: string; out: string; guests: number }
}) {
  const d = t(locale)
  const router = useRouter()
  const [checkIn, setIn] = useState(initial?.in || addDays(today, 14))
  const [checkOut, setOut] = useState(initial?.out || addDays(today, 17))
  const [guests, setGuests] = useState(initial?.guests || 2)
  const nights = nightsBetween(checkIn, checkOut)
  const ok = nights >= 1 && nights <= 14 && checkIn >= today

  return (
    <form
      className="card-shadow grid gap-3 rounded-3xl bg-white p-3 text-ink sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end sm:p-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (ok) router.push(`/${locale}/stay?in=${checkIn}&out=${checkOut}&guests=${guests}`)
      }}
    >
      <label>
        <span className="label">{d.search.checkIn}</span>
        <input
          type="date"
          className="field"
          min={today}
          max={addDays(today, 365)}
          value={checkIn}
          onChange={(e) => {
            setIn(e.target.value)
            if (e.target.value >= checkOut) setOut(addDays(e.target.value, 2))
          }}
          required
        />
      </label>
      <label>
        <span className="label">
          {d.search.checkOut}{' '}
          {ok && <span className="normal-case tracking-normal text-lagoon">· {d.search.nights(nights)}</span>}
        </span>
        <input
          type="date"
          className="field"
          min={addDays(checkIn, 1)}
          max={addDays(checkIn, 14)}
          value={checkOut}
          onChange={(e) => setOut(e.target.value)}
          required
        />
      </label>
      <div>
        <span className="label">{d.search.guests}</span>
        <div className="flex h-[50px] items-center rounded-[14px] border border-ink/15">
          <button
            type="button"
            className="h-full w-11 text-xl"
            onClick={() => setGuests((g) => Math.max(1, g - 1))}
            aria-label="−"
          >
            −
          </button>
          <span className="w-8 text-center font-semibold" aria-live="polite">
            {guests}
          </span>
          <button
            type="button"
            className="h-full w-11 text-xl"
            onClick={() => setGuests((g) => Math.min(5, g + 1))}
            aria-label="+"
          >
            +
          </button>
        </div>
      </div>
      <button className="btn btn-primary h-[50px]" disabled={!ok}>
        {d.search.cta}
      </button>
    </form>
  )
}
