import type { Locale } from './catalog'
import { convert, type Currency } from './currency'
import { en, type Dict } from './dict/en'
import { es } from './dict/es'
import { fr } from './dict/fr'

export type { Dict }
export const locales: Locale[] = ['en', 'es', 'fr']
export const isLocale = (s: string): s is Locale => (locales as string[]).includes(s)

export const dict: Record<Locale, Dict> = { en, es, fr }
export const t = (l: Locale) => dict[l]

// The Intl tag behind each site language: US English, Latin American Spanish, French.
export const intlTag: Record<Locale, string> = { en: 'en-US', es: 'es-419', fr: 'fr-FR' }
export const ogLocale: Record<Locale, string> = { en: 'en_US', es: 'es_419', fr: 'fr_FR' }
export const languageNames: Record<Locale, string> = { en: 'English', es: 'Español', fr: 'Français' }

// Whole amounts. Prices are in US dollars; another currency shows an
// approximate conversion marked with "≈".
export function money(usd: number, l: Locale, cur: Currency = 'USD') {
  const text = new Intl.NumberFormat(intlTag[l], {
    style: 'currency',
    currency: cur,
    maximumFractionDigits: 0,
  }).format(convert(usd, cur))
  return cur === 'USD' ? text : `≈ ${text}`
}

export function longDate(d: string, l: Locale) {
  return new Date(d + 'T00:00:00Z').toLocaleDateString(intlTag[l], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
}
