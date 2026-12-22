'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { Locale } from '@/lib/catalog'
import { t } from '@/lib/i18n'

export default function Header({ locale }: { locale: Locale }) {
  const d = t(locale)
  const path = usePathname()
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)
  const other: Locale = locale === 'en' ? 'es' : 'en'
  const [qs, setQs] = useState('')
  const switchHref = path.replace(/^\/(en|es)/, `/${other}`) + qs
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
  ]
  const light = home && !solid && !open

  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${light ? 'bg-gradient-to-b from-deep/60 to-transparent text-white' : 'bg-shell/90 text-ink shadow-sm backdrop-blur'}`}>
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
        <Link href={`/${locale}`} className="font-serif text-2xl font-semibold tracking-tight">
          Marea <span className={`italic ${light ? 'text-coral' : 'text-coral-deep'}`}>Bay</span>
        </Link>
        <nav className="hidden items-center gap-7 text-sm font-medium md:flex" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="opacity-85 transition hover:opacity-100">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <a
            href={switchHref}
            onClick={() => {
              document.cookie = `mb-lang=${other};path=/;max-age=31536000;samesite=lax`
            }}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold uppercase tracking-wider ${light ? 'border-white/50' : 'border-ink/20'}`}
            hrefLang={other}
          >
            {other}
            <span className="sr-only">{other === 'es' ? ' · Ver en español' : ' · View in English'}</span>
          </a>
          <Link href={`/${locale}/stay`} className="btn btn-coral hidden !px-4 !py-2 text-sm sm:inline-flex">
            {d.nav.book}
          </Link>
          <button className="grid h-10 w-10 place-items-center md:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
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
          <Link href={`/${locale}/stay`} onClick={() => setOpen(false)} className="btn btn-coral mt-2 w-full">
            {d.nav.book}
          </Link>
        </nav>
      )}
    </header>
  )
}
