import 'server-only'
import { Pool, type PoolClient } from 'pg'

// One small connection pool per server instance, shared through globalThis so hot reloads in
// development don't open a new pool each time. TLS everywhere except a local database.
const g = globalThis as unknown as { __mbPool?: Pool; __mbReady?: Promise<void> }

/** The database is configured for this deployment (DATABASE_URL or POSTGRES_URL). */
export const hasDatabase = () => Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL)

export function pool() {
  if (!g.__mbPool) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL
    if (!url) throw new NoDatabase()
    g.__mbPool = new Pool({
      connectionString: url,
      max: 3,
      ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: true },
    })
  }
  return g.__mbPool
}

/** Runs `fn` in one transaction: COMMIT when it returns, ROLLBACK when it throws. */
export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool().connect()
  try {
    await c.query('BEGIN')
    const r = await fn(c)
    await c.query('COMMIT')
    return r
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {})
    throw e
  } finally {
    c.release()
  }
}

/** The schema is created once per server instance; failures are retried on the next request. */
export function once(make: () => Promise<void>) {
  if (!g.__mbReady) {
    g.__mbReady = make().catch((e) => {
      g.__mbReady = undefined
      throw e
    })
  }
  return g.__mbReady
}

/** No database is configured: routes answer 503 "offline" and the site keeps booking by reference. */
export class NoDatabase extends Error {
  constructor() {
    super('DATABASE_URL is not set')
  }
}
