import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from 'node:crypto'

// Password hashing and session tokens. Pure Node crypto, no database, so it is easy to test.

const scrypt = (password: string, salt: Buffer, keylen: number, opts: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) =>
    scryptCb(password, salt, keylen, opts, (err, key) => (err ? reject(err) : resolve(key))),
  )

const PARAMS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }

/** "scrypt$<salt>$<hash>" with a fresh 16-byte salt per password. */
export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  const key = await scrypt(password, salt, 32, PARAMS)
  return `scrypt$${salt.toString('base64url')}$${key.toString('base64url')}`
}

/** Constant-time check of a password against a stored hash. */
export async function verifyPassword(password: string, stored: string) {
  const [kind, salt, hash] = stored.split('$')
  if (kind !== 'scrypt' || !salt || !hash) return false
  const want = Buffer.from(hash, 'base64url')
  const got = await scrypt(password, Buffer.from(salt, 'base64url'), want.length, PARAMS)
  return got.length === want.length && timingSafeEqual(got, want)
}

/** A random 32-byte session token for the browser; only its SHA-256 is stored. */
export const newToken = () => randomBytes(32).toString('base64url')
export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')

/** The token from an `Authorization: Bearer …` header, if it looks like one of ours. */
export function bearer(req: Request) {
  const m = /^Bearer ([A-Za-z0-9_-]{40,60})$/.exec(req.headers.get('authorization') || '')
  return m ? m[1] : null
}

/** The visitor's network, hashed so no address is stored (first hop of x-forwarded-for on Vercel). */
export function ipHash(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local'
  return sha256('marea-bay:' + ip).slice(0, 32)
}

export type SignUpInput = { name: string; email: string; password: string }

/** Checks sign-up details; returns a message key for the form, or null when they are fine. */
export function signUpProblem(b: Partial<Record<keyof SignUpInput, unknown>>): string | null {
  if (typeof b.name !== 'string' || b.name.trim().length < 2 || b.name.length > 80) return 'name'
  if (typeof b.email !== 'string' || b.email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim()))
    return 'email'
  if (typeof b.password !== 'string' || b.password.length < 8 || b.password.length > 200) return 'password'
  return null
}

/** Addresses that become the hotel owner when they sign up or sign in (OWNER_EMAILS, comma separated). */
export const ownerEmails = () =>
  (process.env.OWNER_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)

/** "ana@example.com" -> "a••@example.com", for the demo owner view. */
export function maskEmail(email: string) {
  const [user, domain] = email.split('@')
  if (!domain) return '•••'
  return `${user.slice(0, 1)}••@${domain}`
}

/** "Ana Ruiz" -> "Ana R.", for the demo owner view. */
export function maskName(name: string) {
  const parts = name.trim().split(/\s+/)
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0]
}
