'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { Locale } from '@/lib/catalog'
import { currencies, type Currency } from '@/lib/currency'
import { languageNames, locales, t } from '@/lib/i18n'
import { setCurrency, useCurrency } from './Currency'
import { accountText } from '@/lib/dict/account'

export default function Header({ locale }: { locale: Locale }) {
  const d = t(locale)
  const path = usePathname()
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)
  const [qs, setQs] = useState('')
  const cur = useCurrency()
  const hrefFor = (l: Locale) => path.replace(/^\/(en|es|fr)/, `/${l}`) + qs
  const switchLanguage = (l: Locale) => {
    document.cookie = `mb-lang=${l};path=/;max-age=31536000;samesite=lax`
    window.location.assign(hrefFor(l))
  }
  const home = path === `/${locale}`

  useEffect(() => setQs(window.location.search), [path])

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 30)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  const links = [
    { href: `/${locale}#rooms`, label: d.nav.stay },
    { href: `/${locale}#experiences`, label: d.nav.experiences },
    { href: `/${locale}#hotel`, label: d.nav.hotel },
    { href: `/${locale}/manage`, label: d.nav.manage },
    { href: `/${locale}/account`, label: accountText[locale].nav },
  ]
  const light = home && !solid && !open

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${light ? 'bg-gradient-to-b from-deep/60 to-transparent text-white' : 'bg-shell/90 text-ink shadow-sm backdrop-blur'}`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
        <Link href={`/${locale}`} className="flex items-center gap-2 font-serif text-2xl font-semibold tracking-tight">
          <svg aria-hidden="true" viewBox="0 0 32 32" className="h-8 w-8 shrink-0">
            <defs>
              <linearGradient id="mb-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#6d28d9" />
                <stop offset=".55" stopColor="#f9735b" />
                <stop offset="1" stopColor="#fdba74" />
              </linearGradient>
              <clipPath id="mb-clip">
                <rect width="32" height="32" rx="8" />
              </clipPath>
            </defs>
            <g clipPath="url(#mb-clip)">
              <rect width="32" height="32" fill="url(#mb-sky)" />
              <circle cx="19.5" cy="15.5" r="5" fill="#fde68a" />
              <rect y="18.5" width="32" height="14" fill="#0b3b3c" />
              <path
                d="M3 22.5q2.2-1 4.5 0t4.5 0 4.5 0 4.5 0 4.5 0 4.5 0"
                fill="none"
                stroke="#5eead4"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d="M3 26.5q2.2-1 4.5 0t4.5 0 4.5 0 4.5 0 4.5 0 4.5 0"
                fill="none"
                stroke="#5eead4"
                strokeOpacity=".55"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </g>
          </svg>
          <span>
            Marea <span className={`italic ${light ? 'text-coral' : 'text-coral-deep'}`}>Bay</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-7 text-sm font-medium md:flex" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="opacity-85 transition hover:opacity-100">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Prefs
            locale={locale}
            cur={cur}
            light={light}
            onLanguage={switchLanguage}
            id="top"
            className="hidden sm:flex"
          />
          <Link href={`/${locale}/stay`} className="btn btn-primary hidden !px-4 !py-2 text-sm sm:inline-flex">
            {d.nav.book}
          </Link>
          <button
            className="grid h-10 w-10 place-items-center md:hidden"
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <span className="text-2xl leading-none">{open ? '×' : '≡'}</span>
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-ink/10 bg-shell px-5 pb-4 md:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block py-3 text-lg">
              {l.label}
            </Link>
          ))}
          <Prefs
            locale={locale}
            cur={cur}
            light={false}
            onLanguage={switchLanguage}
            id="menu"
            className="mt-2 flex sm:hidden"
          />
          <Link href={`/${locale}/stay`} onClick={() => setOpen(false)} className="btn btn-primary mt-3 w-full">
            {d.nav.book}
          </Link>
        </nav>
      )}
    </header>
  )
}

// Language and currency pickers. Native selects keep them keyboard and
// screen-reader friendly on every device.
function Prefs({
  locale,
  cur,
  light,
  onLanguage,
  id,
  className = '',
}: {
  locale: Locale
  cur: Currency
  light: boolean
  onLanguage: (l: Locale) => void
  id: string
  className?: string
}) {
  const d = t(locale)
  const box = `rounded-full border bg-transparent py-1.5 pl-3 pr-7 text-xs font-bold uppercase tracking-wider ${light ? 'border-white/50 text-white [&>option]:text-ink' : 'border-ink/20 text-ink'}`
  return (
    <div className={`items-center gap-2 ${className}`}>
      <label className="sr-only" htmlFor={`lang-${id}`}>
        {d.prefs.language}
      </label>
      <select id={`lang-${id}`} className={box} value={locale} onChange={(e) => onLanguage(e.target.value as Locale)}>
        {locales.map((l) => (
          <option key={l} value={l} lang={l}>
            {l.toUpperCase()} · {languageNames[l]}
          </option>
        ))}
      </select>
      <label className="sr-only" htmlFor={`cur-${id}`}>
        {d.prefs.currency}
      </label>
      <select id={`cur-${id}`} className={box} value={cur} onChange={(e) => setCurrency(e.target.value as Currency)}>
        {currencies.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
    </div>
  )
}
