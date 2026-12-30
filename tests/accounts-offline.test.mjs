import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hashPassword, verifyPassword, signUpProblem, maskEmail, maskName, bearer, newToken } from '../lib/passwords.ts'
import { csvCell, toCsv } from '../lib/csv.ts'

// No database here: password hashing, input checks, masking, CSV, and the "offline" answers.
delete process.env.DATABASE_URL
delete process.env.POSTGRES_URL

test('passwords are salted scrypt hashes checked in constant time', async () => {
  const a = await hashPassword('sea-breeze-9')
  const b = await hashPassword('sea-breeze-9')
  assert.notEqual(a, b)
  assert.equal(await verifyPassword('sea-breeze-9', a), true)
  assert.equal(await verifyPassword('sea-breeze-8', a), false)
  assert.equal(await verifyPassword('x', 'not-a-hash'), false)
})

test('sign-up details are checked with a clear reason', () => {
  assert.equal(signUpProblem({ name: 'A', email: 'a@b.co', password: 'longenough' }), 'name')
  assert.equal(signUpProblem({ name: 'Ana', email: 'nope', password: 'longenough' }), 'email')
  assert.equal(signUpProblem({ name: 'Ana', email: 'a@b.co', password: 'short' }), 'password')
  assert.equal(signUpProblem({ name: 'Ana', email: 'a@b.co', password: 'longenough' }), null)
})

test('bearer tokens are read only in our format', () => {
  const t = newToken()
  assert.equal(bearer(new Request('http://x', { headers: { authorization: `Bearer ${t}` } })), t)
  assert.equal(bearer(new Request('http://x', { headers: { authorization: 'Bearer <script>' } })), null)
  assert.equal(bearer(new Request('http://x')), null)
})

test('the demo owner sees guests masked', () => {
  assert.equal(maskEmail('ana@example.com'), 'a••@example.com')
  assert.equal(maskName('Ana María Ruiz'), 'Ana R.')
  assert.equal(maskName('Ana'), 'Ana')
})

test('CSV cells are quoted and formula-safe', () => {
  assert.equal(csvCell('=SUM(A1)'), `"'=SUM(A1)"`)
  assert.equal(csvCell('-2'), `"'-2"`)
  assert.equal(csvCell('say "hi"'), '"say ""hi"""')
  assert.equal(csvCell(null), '""')
  assert.equal(toCsv([['a', 1]]), '"a","1"\r\n')
})

test('account and owner routes answer 503 "offline" with no database', async () => {
  const auth = await import('../app/api/auth/route.ts')
  const owner = await import('../app/api/owner/route.ts')
  const signin = await auth.POST(
    new Request('http://x/api/auth', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'signin', email: 'a@b.co', password: 'longenough' }),
    }),
  )
  assert.equal(signin.status, 503)
  assert.equal((await signin.json()).error, 'offline')
  // Signed out is known without the database.
  assert.equal((await owner.GET(new Request('http://x/api/owner'))).status, 401)
  assert.deepEqual(await (await auth.GET(new Request('http://x/api/auth'))).json(), { user: null })
})
