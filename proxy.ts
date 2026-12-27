import { NextResponse, type NextRequest } from 'next/server'

// Send "/" (and any path without a language) to /en, /es or /fr, from the
// visitor's saved choice or their browser language.
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl
  if (/^\/(en|es|fr)(\/|$)/.test(pathname)) return NextResponse.next()
  const saved = req.cookies.get('mb-lang')?.value
  const accept = req.headers.get('accept-language') || ''
  const lang = saved === 'es' || saved === 'en' || saved === 'fr' ? saved : fromAcceptLanguage(accept)
  const url = req.nextUrl.clone()
  url.pathname = `/${lang}${pathname === '/' ? '' : pathname}`
  url.search = search
  return NextResponse.redirect(url)
}

// The first language in the visitor's list that the site speaks, else English.
export function fromAcceptLanguage(accept: string): 'en' | 'es' | 'fr' {
  const tags = accept
    .split(',')
    .map((part) => {
      const [tag, q] = part.trim().split(';q=')
      return { lang: tag.toLowerCase().split('-')[0], q: q === undefined ? 1 : Number(q) || 0 }
    })
    .filter((x) => x.lang && x.q > 0)
    .sort((a, b) => b.q - a.q)
  for (const { lang } of tags) if (lang === 'en' || lang === 'es' || lang === 'fr') return lang
  return 'en'
}

export const config = { matcher: ['/((?!api|_next|.*\\..*).*)'] }
