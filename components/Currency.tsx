'use client'

import { useSyncExternalStore } from 'react'
import type { Locale } from '@/lib/catalog'
import { currencyForLanguageTag, isCurrency, type Currency } from '@/lib/currency'
import { money, t } from '@/lib/i18n'

// The visitor's display currency: their saved choice, else a guess from the
// browser's region, else US dollars. The server always renders US dollars.
const COOKIE = 'mb-cur'
let current: Currency | null = null
const listeners = new Set<() => void>()

function read(): Currency {
  if (current) return current
  const saved = document.cookie.match(/(?:^|;\s*)mb-cur=([A-Z]{3})/)?.[1]
  current = isCurrency(saved) ? saved : currencyForLanguageTag(navigator.languages?.[0] || navigator.language)
  return current
}

export function setCurrency(c: Currency) {
  current = c
  document.cookie = `${COOKIE}=${c};path=/;max-age=31536000;samesite=lax`
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export function useCurrency(): Currency {
  return useSyncExternalStore(subscribe, read, () => 'USD' as Currency)
}

export function Money({ usd, locale }: { usd: number; locale: Locale }) {
  return <>{money(usd, locale, useCurrency())}</>
}

// Shown beside a total when the visitor views another currency: the real
// US-dollar amount they pay, and that the conversion is approximate.
export function PayInNote({ usd, locale }: { usd: number; locale: Locale }) {
  const cur = useCurrency()
  if (cur === 'USD') return null
  const d = t(locale)
  return (
    <p className="mt-2 text-xs text-ink/70">
      {d.prefs.payIn(money(usd, locale))} {d.prefs.approx}
    </p>
  )
}
