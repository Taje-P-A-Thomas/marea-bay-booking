import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { freshDatabase, request, skip } from './support/database.mjs'

// Accounts, sessions, rate limits and "My bookings" against a real PostgreSQL (see support/database.mjs).
let auth, guest, db, pgmod, route, mine, dates
before(async () => {
  if (skip) return
  await freshDatabase('accounts_tests')
  process.env.OWNER_EMAILS = 'owner@marea.example'
  auth = await import('../lib/auth.ts')
  guest = await import('../lib/guestBookings.ts')
  db = await import('../lib/db.ts')
  pgmod = await import('../lib/pg.ts')
  route = await import('../app/api/auth/route.ts')
  mine = await import('../app/api/me/bookings/route.ts')
  dates = await import('../lib/dates.ts')
})
after(async () => {
  if (!skip) await pgmod.pool().end()
})

const far = (n) => dates.addDays(dates.todayAtHotel(), 250 + n)

test('sign up, sign in and sign out with a hashed session', { skip }, async () => {
  const res = await route.POST(
    request('/api/auth', {
      method: 'POST',
      body: { action: 'signup', name: 'Ana Ruiz', email: 'Ana@Example.com', password: 'sea-breeze-9' },
    }),
  )
  assert.equal(res.status, 201)
  const { user, token } = await res.json()
  assert.equal(user.email, 'ana@example.com')
  assert.equal(user.role, 'guest')
  // Only the SHA-256 of the token is stored, and the password only as a scrypt hash.
  const { rows } = await pgmod.pool().query('select token_hash from sessions')
  assert.ok(rows.every((r) => r.token_hash !== token && r.token_hash.length === 64))
  const u = await pgmod.pool().query('select password_hash from users where email = $1', ['ana@example.com'])
  assert.match(u.rows[0].password_hash, /^scrypt\$/)

  const me = await (await route.GET(request('/api/auth', { token }))).json()
  assert.equal(me.user.name, 'Ana Ruiz')

  const dup = await route.POST(
    request('/api/auth', {
      method: 'POST',
      ip: '203.0.113.2',
      body: { action: 'signup', name: 'Ana', email: 'ana@example.com', password: 'another-pass' },
    }),
  )
  assert.equal(dup.status, 409)
  assert.equal((await dup.json()).error, 'email_taken')

  const wrong = await route.POST(
    request('/api/auth', {
      method: 'POST',
      body: { action: 'signin', email: 'ana@example.com', password: 'nope-nope' },
    }),
  )
  assert.equal(wrong.status, 401)
  const ok = await route.POST(
    request('/api/auth', {
      method: 'POST',
      body: { action: 'signin', email: 'ANA@example.com', password: 'sea-breeze-9' },
    }),
  )
  assert.equal(ok.status, 200)

  await route.POST(request('/api/auth', { method: 'POST', token, body: { action: 'signout' } }))
  assert.equal((await (await route.GET(request('/api/auth', { token }))).json()).user, null)
})

test('sign-up checks its fields and OWNER_EMAILS makes the owner', { skip }, async () => {
  const short = await route.POST(
    request('/api/auth', {
      method: 'POST',
      ip: '198.51.100.9',
      body: { action: 'signup', name: 'Bo', email: 'bo@example.com', password: 'short' },
    }),
  )
  assert.equal((await short.json()).error, 'bad_password')
  const res = await route.POST(
    request('/api/auth', {
      method: 'POST',
      ip: '198.51.100.9',
      body: { action: 'signup', name: 'Owner', email: 'owner@marea.example', password: 'owner-pass-1' },
    }),
  )
  assert.equal((await res.json()).user.role, 'owner')
})

test('sign-in is limited to 10 tries per network per 10 minutes', { skip }, async () => {
  const tryOnce = () =>
    route.POST(
      request('/api/auth', {
        method: 'POST',
        ip: '192.0.2.77',
        body: { action: 'signin', email: 'x@example.com', password: 'wrong-pass' },
      }),
    )
  for (let i = 0; i < 10; i++) assert.equal((await tryOnce()).status, 401)
  const blocked = await tryOnce()
  assert.equal(blocked.status, 429)
  assert.equal((await blocked.json()).error, 'too_many')
  // Another network is not affected.
  const other = await route.POST(
    request('/api/auth', {
      method: 'POST',
      ip: '192.0.2.78',
      body: { action: 'signin', email: 'x@example.com', password: 'wrong-pass' },
    }),
  )
  assert.equal(other.status, 401)
})

test('a guest sees and cancels only their own bookings', { skip }, async () => {
  const a = await auth.signUp({ name: 'Guest A', email: 'a@example.com', password: 'password-a' })
  const b = await auth.signUp({ name: 'Guest B', email: 'b@example.com', password: 'password-b' })
  const mineA = await db.createBooking({
    kind: 'room',
    item: 'ocean-king',
    checkIn: far(0),
    checkOut: far(2),
    guests: 2,
    name: 'Guest A',
    email: 'a@example.com',
    lang: 'en',
    userId: a.user.id,
  })
  // Made signed out by B, then added to B's account with the reference and email.
  const loose = await db.createBooking({
    kind: 'room',
    item: 'garden-casita',
    checkIn: far(3),
    checkOut: far(4),
    guests: 1,
    name: 'Guest B',
    email: 'b@example.com',
    lang: 'en',
  })

  const listA = await (await mine.GET(request('/api/me/bookings', { token: a.token }))).json()
  assert.deepEqual(
    listA.bookings.map((x) => x.ref),
    [mineA.ref],
  )
  assert.equal((await mine.GET(request('/api/me/bookings'))).status, 401)

  // A can't take B's booking even knowing the reference, without B's email.
  const steal = await mine.POST(
    request('/api/me/bookings', { method: 'POST', token: a.token, body: { ref: loose.ref, email: 'a@example.com' } }),
  )
  assert.equal(steal.status, 404)
  const claimed = await mine.POST(
    request('/api/me/bookings', { method: 'POST', token: b.token, body: { ref: loose.ref, email: 'B@example.com' } }),
  )
  assert.equal(claimed.status, 200)
  // Once it is B's, A can't claim it even with the right email.
  assert.equal(await guest.claim(a.user.id, loose.ref, 'b@example.com'), null)

  assert.equal(await guest.cancelMine(b.user.id, mineA.ref), null)
  const cancelled = await guest.cancelMine(a.user.id, mineA.ref)
  assert.equal(cancelled.status, 'cancelled')
})

test('the demo guest opens with sample bookings and never keeps more than 3', { skip }, async () => {
  const res = await route.POST(request('/api/auth', { method: 'POST', ip: '198.51.100.20', body: { action: 'demo' } }))
  const { user, token } = await res.json()
  assert.equal(user.demo, true)
  const first = await (await mine.GET(request('/api/me/bookings', { token }))).json()
  assert.equal(first.bookings.filter((x) => x.status === 'confirmed').length, 2)
  for (let i = 0; i < 3; i++)
    await db.createBooking({
      kind: 'room',
      item: 'ocean-king',
      checkIn: far(10 + i * 3),
      checkOut: far(11 + i * 3),
      guests: 1,
      name: 'Demo guest',
      email: auth.DEMO_GUEST.email,
      lang: 'en',
      userId: user.id,
      keepLatest: 3,
    })
  const after = await (await mine.GET(request('/api/me/bookings', { token }))).json()
  assert.equal(after.bookings.filter((x) => x.status === 'confirmed').length, 3)
  // Demo accounts can't be signed into with a password.
  assert.equal(await auth.signIn(auth.DEMO_GUEST.email, 'anything-at-all'), null)
})
