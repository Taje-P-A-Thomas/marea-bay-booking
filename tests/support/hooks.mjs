import { existsSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = new URL('../../', import.meta.url)

export async function resolve(specifier, context, next) {
  if (specifier === 'server-only') return { url: 'data:text/javascript,export {}', shortCircuit: true }
  if (specifier === '@/lib/db') return { url: new URL('tests/support/fake-db.mjs', root).href, shortCircuit: true }
  let target = specifier
  if (specifier.startsWith('@/')) target = new URL(specifier.slice(2), root).href
  else if (specifier.startsWith('.') && context.parentURL) target = new URL(specifier, context.parentURL).href
  if (target.startsWith('file:') && !/\.[cm]?[jt]sx?$/.test(target)) {
    for (const ext of ['.ts', '.tsx', '/index.ts']) {
      const candidate = target + ext
      if (existsSync(fileURLToPath(candidate))) return next(pathToFileURL(fileURLToPath(candidate)).href, context)
    }
  }
  try {
    return await next(target, context)
  } catch (e) {
    // Packages without an exports map (like next/server) are found by bundlers without the .js extension.
    if (e?.code === 'ERR_MODULE_NOT_FOUND' && !target.startsWith('file:') && !/\.[cm]?js$/.test(target)) {
      return next(`${target}.js`, context)
    }
    throw e
  }
}
