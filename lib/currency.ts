// Display currencies. Prices are set and charged in US dollars; other
// currencies are shown as approximate conversions at fixed reference rates.
export const currencies = ['USD', 'JMD', 'CAD', 'EUR', 'GBP'] as const
export type Currency = (typeof currencies)[number]

// Units of each currency per US dollar. Reference rates from December 23, 2026
// (Banque de France daily parities for EUR, GBP and CAD; Bank of Jamaica
// average selling rate for JMD). Update together with RATES_DATE.
export const RATES: Record<Currency, number> = { USD: 1, JMD: 159.5, CAD: 1.438, EUR: 0.9365, GBP: 0.7836 }
export const RATES_DATE = '2026-12-23'

export const isCurrency = (s: unknown): s is Currency =>
  typeof s === 'string' && (currencies as readonly string[]).includes(s)

const EURO_REGIONS = new Set(
  'AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK MC SM VA AD ME XK GP MQ GF RE YT PM BL MF'.split(' '),
)

// Best guess from a browser language tag such as "en-CA" or "fr-FR".
// Anything else, including plain "es" or "en", stays in US dollars.
export function currencyForLanguageTag(tag: string | undefined | null): Currency {
  const region = (tag || '').split(/[-_]/)[1]?.toUpperCase()
  if (!region) return 'USD'
  if (region === 'JM') return 'JMD'
  if (region === 'CA') return 'CAD'
  if (region === 'GB' || region === 'UK' || region === 'IM' || region === 'JE' || region === 'GG') return 'GBP'
  if (EURO_REGIONS.has(region)) return 'EUR'
  return 'USD'
}

export function convert(usd: number, cur: Currency) {
  return usd * RATES[cur]
}
