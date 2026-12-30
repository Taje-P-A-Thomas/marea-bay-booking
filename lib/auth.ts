import 'server-only'
import { pool } from './pg'
import { ready } from './schema'
import {
  bearer,
  hashPassword,
  ipHash,
  newToken,
  ownerEmails,
  sha256,
  verifyPassword,
  type SignUpInput,
} from './passwords'

// Accounts for guests and the hotel owner. Sessions last 30 days (the shared demo accounts 1 day).

export type Role = 'guest' | 'owner'
export type User = { id: number; email: string; name: string; role: Role; demo: boolean }

const DAY_MS = 86400000
export const DEMO_GUEST = { email: 'guest-demo@marea-bay.example', name: 'Demo guest' }
export const DEMO_OWNER = { email: 'owner-demo@marea-bay.example', name: 'Demo owner' }

export class TooManyAttempts extends Error {}
export class EmailTaken extends Error {}

/** At most `limit` tries per network per 10 minutes for each bucket (sign-in, sign-up, add booking). */
export async function rateLimit(req: Request, bucket: string, limit = 10) {
  await ready()
  const ip = ipHash(req)
  const db = pool()
  await db.query(`delete from auth_attempts where at < now() - interval '1 day'`)
  const { rows } = await db.query(
    `select count(*)::int as n from auth_attempts where bucket = $1 and ip_hash = $2 and at > now() - interval '10 minutes'`,
    [bucket, ip],
  )
  if (rows[0].n >= limit) throw new TooManyAttempts()
  await db.query(`insert into auth_attempts (bucket, ip_hash) values ($1, $2)`, [bucket, ip])
}

async function startSession(userId: number, days: number) {
  const token = newToken()
  await pool().query(`insert into sessions (token_hash, user_id, expires_at) values ($1, $2, $3)`, [
    sha256(token),
    userId,
    new Date(Date.now() + days * DAY_MS),
  ])
  return token
}

const toUser = (r: Record<string, unknown>): User => ({
  id: r.id as number,
  email: r.email as string,
  name: r.name as string,
  role: r.role as Role,
  demo: r.demo as boolean,
})

export async function signUp(input: SignUpInput) {
  await ready()
  const email = input.email.trim().toLowerCase()
  const role: Role = ownerEmails().includes(email) ? 'owner' : 'guest'
  const hash = await hashPassword(input.password)
  const { rows } = await pool().query(
    `insert into users (email, name, password_hash, role) values ($1, $2, $3, $4)
     on conflict (email) do nothing returning id, email, name, role, demo`,
    [email, input.name.trim(), hash, role],
  )
  if (!rows[0]) throw new EmailTaken()
  const user = toUser(rows[0])
  return { user, token: await startSession(user.id, 30) }
}

/** Null when the email or password is wrong (the same answer for both). */
export async function signIn(emailIn: string, password: string) {
  await ready()
  const email = emailIn.trim().toLowerCase()
  const { rows } = await pool().query(
    `select id, email, name, role, demo, password_hash from users where email = $1 and not demo`,
    [email],
  )
  // Hash anyway when the account doesn't exist, so the answer takes as long either way.
  const ok = await verifyPassword(password, rows[0]?.password_hash ?? 'scrypt$AAAAAAAAAAAAAAAAAAAAAA$AAAA')
  if (!rows[0] || !ok) return null
  let user = toUser(rows[0])
  if (ownerEmails().includes(email) && user.role !== 'owner') {
    await pool().query(`update users set role = 'owner' where id = $1`, [user.id])
    user = { ...user, role: 'owner' }
  }
  return { user, token: await startSession(user.id, 30) }
}

/** The shared demo guest or the read-only demo owner. Its password is random and never used. */
export async function signInDemo(as: 'guest' | 'owner') {
  await ready()
  const who = as === 'owner' ? DEMO_OWNER : DEMO_GUEST
  const { rows } = await pool().query(
    `insert into users (email, name, password_hash, role, demo) values ($1, $2, $3, $4, true)
     on conflict (email) do update set name = excluded.name returning id, email, name, role, demo`,
    [who.email, who.name, 'none$' + newToken(), as],
  )
  const user = toUser(rows[0])
  await pool().query(`delete from sessions where expires_at < now()`)
  return { user, token: await startSession(user.id, 1) }
}

/** The signed-in account for this request, or null. */
export async function currentUser(req: Request): Promise<User | null> {
  const token = bearer(req)
  if (!token) return null
  await ready()
  const { rows } = await pool().query(
    `select u.id, u.email, u.name, u.role, u.demo from sessions s join users u on u.id = s.user_id
      where s.token_hash = $1 and s.expires_at > now()`,
    [sha256(token)],
  )
  return rows[0] ? toUser(rows[0]) : null
}

export async function signOut(req: Request) {
  const token = bearer(req)
  if (!token) return
  await ready()
  await pool().query(`delete from sessions where token_hash = $1`, [sha256(token)])
}
