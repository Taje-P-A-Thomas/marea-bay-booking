import 'server-only'
import { NoDatabase } from './pg'
import { currentUser, TooManyAttempts, type User } from './auth'

// Shared answers for the account and owner routes. Errors are JSON `{ error: code }` with a code the
// pages translate; nothing about the database or a password is ever sent back or logged.

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
export const fail = (error: string, status = 400) => json({ error }, status)

export class HttpError extends Error {
  readonly status: number
  readonly code: string
  constructor(status: number, code: string) {
    super(code)
    this.status = status
    this.code = code
  }
}

/** Reads a JSON body, or throws a 400. */
export async function body(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = await req.json()
    if (b && typeof b === 'object' && !Array.isArray(b)) return b as Record<string, unknown>
  } catch {}
  throw new HttpError(400, 'bad_json')
}

const offline = (e: unknown) =>
  e instanceof NoDatabase ||
  (e instanceof Error && /ECONNREFUSED|ENOTFOUND|ETIMEDOUT|terminated|Connection/i.test(e.message))

/** Runs a route and turns known failures into clear answers: 503 offline, 429, 401, 403. */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn()
  } catch (e) {
    if (e instanceof HttpError) return fail(e.code, e.status)
    if (e instanceof TooManyAttempts) return fail('too_many', 429)
    if (offline(e)) return fail('offline', 503)
    console.error('Request failed:', e instanceof Error ? e.message : 'unknown error')
    return fail('server', 500)
  }
}

export async function requireUser(req: Request): Promise<User> {
  const user = await currentUser(req)
  if (!user) throw new HttpError(401, 'signed_out')
  return user
}

/** The owner view: real owners, and the demo owner (read-only, checked by `requireWriter`). */
export async function requireOwner(req: Request): Promise<User> {
  const user = await requireUser(req)
  if (user.role !== 'owner') throw new HttpError(403, 'not_owner')
  return user
}

/** Changes need a real owner; the demo owner can look but not touch. */
export function requireWriter(user: User) {
  if (user.demo) throw new HttpError(403, 'demo_read_only')
}
