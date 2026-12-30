// Server tests that need a real PostgreSQL run only when TEST_DATABASE_URL is set (CI starts a
// postgres service for them); without it they are skipped, not failed.
// Locally: createdb marea_bay_test, then TEST_DATABASE_URL=postgres://postgres:pg@localhost:5432/marea_bay_test npm test
import pg from 'pg'

export const url = process.env.TEST_DATABASE_URL
export const skip = url ? false : 'TEST_DATABASE_URL is not set'

/**
 * Gives a test file its own empty Postgres schema (test files run in parallel) and points the app's
 * DATABASE_URL at it, so every table is created fresh by the app itself.
 */
export async function freshDatabase(schema) {
  const c = new pg.Client({ connectionString: url })
  await c.connect()
  await c.query(`drop schema if exists ${schema} cascade`)
  await c.query(`create schema ${schema}`)
  await c.end()
  const u = new URL(url)
  u.searchParams.set('options', `-c search_path=${schema}`)
  process.env.DATABASE_URL = u.toString()
}

/** A request from a given network, optionally signed in. */
export function request(path, { method = 'GET', body, token, ip = '203.0.113.1' } = {}) {
  const headers = { 'x-forwarded-for': ip }
  if (body !== undefined) headers['content-type'] = 'application/json'
  if (token) headers.authorization = `Bearer ${token}`
  return new Request(`http://localhost${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}
