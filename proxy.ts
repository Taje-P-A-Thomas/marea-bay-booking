import { NextResponse, type NextRequest } from 'next/server'

// Send "/" (and any path without a language) to /en or /es, from the
// visitor's saved choice or their browser language.
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl
  if (/^\/(en|es)(\/|$)/.test(pathname)) return NextResponse.next()
  const saved = req.cookies.get('mb-lang')?.value
  const accept = req.headers.get('accept-language') || ''
  const lang =
    saved === 'es' || saved === 'en'
      ? saved
      : /^es\b|,\s*es\b/i.test(accept) || accept.toLowerCase().startsWith('es')
        ? 'es'
        : 'en'
  const url = req.nextUrl.clone()
  url.pathname = `/${lang}${pathname === '/' ? '' : pathname}`
  url.search = search
  return NextResponse.redirect(url)
}

export const config = { matcher: ['/((?!api|_next|.*\\..*).*)'] }
