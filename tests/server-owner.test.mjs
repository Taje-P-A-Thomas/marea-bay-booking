import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { freshDatabase, request, skip } from './support/database.mjs'

// The owner view against a real PostgreSQL: roles, read-only demo, blocks, moving bookings, CSV.
let auth, db, pgmod, owner, ownerRoute, changesRoute, blocksRoute, exportRoute, dates
let realOwner, demoOwner, aGuest
before(async () => {
  if (skip) return
  await freshDatabase('owner_tests')
  process.env.OWNER_EMAILS = 'boss@marea.example'
  auth = await import('../lib/auth.ts')
  db = await import('../lib/db.ts')
  pgmod = await import('../lib/pg.ts')
  owner = await import('../lib/owner.ts')
  ownerRoute = await import('../app/api/owner/route.ts')
  changesRoute = await import('../app/api/owner/bookings/route.ts')
  blocksRoute = await import('../app/api/owner/blocks/route.ts')
  exportRoute = await import('../app/api/owner/export/route.ts')
  dates = await import('../lib/dates.ts')
  realOwner = await auth.signUp({ name: 'Boss', email: 'boss@marea.example', password: 'owner-pass-1' })
  demoOwner = await auth.signInDemo('owner')
  aGuest = await auth.signUp({ name: 'Guest', email: 'guest@example.com', password: 'guest-pass-1' })
})
after(async () => {
  if (!skip) await pgmod.pool().end()
})

const far = (n) => dates.addDays(dates.todayAtHotel(), 250 + n)
const villa = (checkIn, checkOut, name = 'Ana Ruiz') =>
  db.createBooking({
    kind: 'room',
    item: 'two-bedroom-villa',
    checkIn,
    checkOut,
    guests: 2,
    name,
    email: 'ana@example.com',
    lang: 'en',
  })

test('only owners reach the owner view, and the demo owner is read-only', { skip }, async () => {
  assert.equal((await ownerRoute.GET(request('/api/owner'))).status, 401)
  assert.equal((await ownerRoute.GET(request('/api/owner', { token: aGuest.token }))).status, 403)
  const day = await ownerRoute.GET(request('/api/owner?view=day', { token: demoOwner.token }))
  assert.equal(day.status, 200)
  assert.equal((await day.json()).readOnly, true)
  const write = await blocksRoute.POST(
    request('/api/owner/blocks', {
      method: 'POST',
      token: demoOwner.token,
      body: { item: 'ocean-king', start: far(0), end: far(1), units: 1 },
    }),
  )
  assert.equal(write.status, 403)
  assert.equal((await write.json()).error, 'demo_read_only')
})

test('blocks take rooms out of sale, and can only use rooms that are free', { skip }, async () => {
  const b1 = await villa(far(20), far(22))
  // The villa has 2 units: one booked, so only one can be blocked on those nights.
  const tooMany = await blocksRoute.POST(
    request('/api/owner/blocks', {
      method: 'POST',
      token: realOwner.token,
      body: { item: 'two-bedroom-villa', start: far(21), end: far(23), units: 2, reason: 'Repairs' },
    }),
  )
  assert.equal((await tooMany.json()).error, 'not_enough_free')
  const ok = await blocksRoute.POST(
    request('/api/owner/blocks', {
      method: 'POST',
      token: realOwner.token,
      body: { item: 'two-bedroom-villa', start: far(21), end: far(23), units: 1, reason: '=Repairs' },
    }),
  )
  assert.equal(ok.status, 201)
  const { block } = await ok.json()
  // Now the night of far(21) is full: one booked, one blocked.
  const left = await db.stayAvailability(far(21), far(22))
  assert.equal(left.find((r) => r.slug === 'two-bedroom-villa').left, 0)
  await assert.rejects(villa(far(21), far(22)), db.SoldOut)
  const occ = await owner.occupancy(far(21), 1)
  const cell = occ.nights[0].cells.find((c) => c.slug === 'two-bedroom-villa')
  assert.deepEqual([cell.booked, cell.blocked, cell.free], [1, 1, 0])
  // Unblocking frees the room again.
  assert.equal(
    (
      await blocksRoute.DELETE(
        request(`/api/owner/blocks?id=${block.id}`, { method: 'DELETE', token: realOwner.token }),
      )
    ).status,
    200,
  )
  assert.ok(await villa(far(21), far(22)))
  assert.ok(b1.ref)
})

test('the owner moves a booking to free dates (re-priced) and is stopped on full ones', { skip }, async () => {
  const b = await villa(far(40), far(42))
  await villa(far(50), far(51), 'Full 1')
  await villa(far(50), far(51), 'Full 2')
  const full = await changesRoute.POST(
    request('/api/owner/bookings', {
      method: 'POST',
      token: realOwner.token,
      body: { action: 'modify', ref: b.ref, checkIn: far(50), checkOut: far(52) },
    }),
  )
  assert.equal((await full.json()).error, 'sold_out')
  const moved = await changesRoute.POST(
    request('/api/owner/bookings', {
      method: 'POST',
      token: realOwner.token,
      body: { action: 'modify', ref: b.ref, checkIn: far(41), checkOut: far(44), guests: 4 },
    }),
  )
  assert.equal(moved.status, 200)
  const { rows } = await pgmod
    .pool()
    .query('select check_in::text, check_out::text, guests, total from bookings where ref = $1', [b.ref])
  assert.deepEqual([rows[0].check_in, rows[0].check_out, rows[0].guests], [far(41), far(44), 4])
  assert.ok(rows[0].total > b.total)
  // Moving onto its own nights doesn't count itself as a clash.
  const same = await changesRoute.POST(
    request('/api/owner/bookings', {
      method: 'POST',
      token: realOwner.token,
      body: { action: 'modify', ref: b.ref, guests: 3 },
    }),
  )
  assert.equal(same.status, 200)
  const cancel = await changesRoute.POST(
    request('/api/owner/bookings', { method: 'POST', token: realOwner.token, body: { action: 'cancel', ref: b.ref } }),
  )
  assert.equal(cancel.status, 200)
  const again = await changesRoute.POST(
    request('/api/owner/bookings', { method: 'POST', token: realOwner.token, body: { action: 'cancel', ref: b.ref } }),
  )
  assert.equal((await again.json()).error, 'cannot_cancel')
})

test('the day sheet lists arrivals and departures; the demo owner sees names masked', { skip }, async () => {
  await villa(far(60), far(62), 'Maria Lopez')
  const real = await owner.daySheet(far(60), false)
  assert.ok(real.arrivals.some((r) => r.name === 'Maria Lopez' && r.email === 'ana@example.com'))
  const demo = await (
    await ownerRoute.GET(request(`/api/owner?view=day&date=${far(60)}`, { token: demoOwner.token }))
  ).json()
  assert.ok(demo.arrivals.some((r) => r.name === 'Maria L.' && r.email === 'a••@example.com'))
  const dep = await owner.daySheet(far(62), false)
  assert.ok(dep.departures.some((r) => r.name === 'Maria Lopez'))
})

test('the bookings list pages and searches; the CSV is formula-safe', { skip }, async () => {
  await villa(far(70), far(71), '=HYPERLINK("x")')
  const list = await (
    await ownerRoute.GET(request('/api/owner?view=bookings&q=hyperlink', { token: realOwner.token }))
  ).json()
  assert.equal(list.total, 1)
  const all = await (
    await ownerRoute.GET(request('/api/owner?view=bookings&page=1', { token: realOwner.token }))
  ).json()
  assert.ok(all.bookings.length <= 25 && all.total >= all.bookings.length)
  const csv = await (await exportRoute.GET(request('/api/owner/export?q=hyperlink', { token: realOwner.token }))).text()
  assert.match(csv, /"'=HYPERLINK\(""x""\)"/)
  assert.match(csv.split('\r\n')[0], /^"Reference","Type"/)
})
