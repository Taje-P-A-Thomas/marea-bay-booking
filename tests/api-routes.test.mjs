import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { fake } from './support/fake-db.mjs'
import { roomBySlug } from '../lib/catalog.ts'
import { stayQuote } from '../lib/pricing.ts'
import { POST as book } from '../app/api/bookings/route.ts'
import { POST as lookup } from '../app/api/bookings/lookup/route.ts'
import { POST as cancel } from '../app/api/bookings/cancel/route.ts'
import { GET as stay } from '../app/api/availability/stay/route.ts'
import { GET as roomMonth } from '../app/api/availability/room/route.ts'
import { GET as tourSlots } from '../app/api/availability/tour/route.ts'

// The routes run against the in-memory fake in tests/support/fake-db.mjs; "now" is Wednesday 3 March 2027 in Kingston.
beforeEach((t) => {
  fake.reset()
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-03-03T17:00:00Z') })
})

const post = (body) =>
  new Request('http://localhost/api/x', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
const get = (path) => new Request(`http://localhost${path}`)
const room = {
  kind: 'room',
  item: 'ocean-king',
  checkIn: '2027-03-10',
  checkOut: '2027-03-12',
  guests: 2,
  name: ' Ana Ruiz ',
  email: 'ana@example.com',
  lang: 'es',
}
const tour = {
  kind: 'tour',
  item: 'river-rafting',
  date: '2027-03-04',
  time: '09:00',
  guests: 3,
  name: 'Ana',
  email: 'ana@example.com',
}

test('a valid room booking is created (201) with a trimmed name', async () => {
  const res = await book(post(room))
  assert.equal(res.status, 201)
  assert.deepEqual(await res.json(), fake.nextBooking)
  assert.deepEqual(fake.calls, [
    [
      'createBooking',
      {
        kind: 'room',
        item: 'ocean-king',
        checkIn: '2027-03-10',
        checkOut: '2027-03-12',
        guests: 2,
        name: 'Ana Ruiz',
        email: 'ana@example.com',
        lang: 'es',
        paypalOrderId: null,
        paymentStatus: null,
      },
    ],
  ])
})

test('a valid tour booking is created and the language defaults to English', async () => {
  const res = await book(post(tour))
  assert.equal(res.status, 201)
  assert.equal(fake.calls[0][1].kind, 'tour')
  assert.equal(fake.calls[0][1].lang, 'en')
})

test('bad booking requests are refused before the database is touched', async () => {
  const cases = [
    ['{not json', 'Invalid JSON'],
    [{ ...room, email: 'nope' }, 'Invalid name or email'],
    [{ ...room, name: 'A' }, 'Invalid name or email'],
    [{ ...room, item: 'penthouse' }, 'Unknown room'],
    [{ ...room, checkIn: '2027-03-01' }, 'Check-in is in the past'],
    [{ ...room, guests: 9 }, 'Too many guests for this room'],
    [{ ...room, guests: 1.5 }, 'Too many guests for this room'],
    [{ ...tour, time: '03:00' }, 'Invalid departure'],
    [{ ...tour, guests: 9 }, '1 to 8 guests per booking'],
    [{ ...room, kind: 'spa' }, 'Unknown booking type'],
    [{ ...room, payment: 'paypal', paypalOrderId: 'lower-case!' }, 'Invalid PayPal order'],
  ]
  for (const [body, error] of cases) {
    const res = await book(post(body))
    assert.equal(res.status, 400, error)
    assert.deepEqual(await res.json(), { error })
  }
  assert.deepEqual(fake.calls, [])
})

// PayPal is asked about the order on the server. These tests swap in a fake fetch and secret.
const ORDER = '5O190127TN364715T'
const roomTotal = stayQuote(roomBySlug('ocean-king').price, room.checkIn, room.checkOut).total
function withPaypal(t, order, { secret = 'test-secret' } = {}) {
  const saved = { id: process.env.PAYPAL_CLIENT_ID, secret: process.env.PAYPAL_CLIENT_SECRET }
  process.env.PAYPAL_CLIENT_ID = 'test-client'
  if (secret) process.env.PAYPAL_CLIENT_SECRET = secret
  else delete process.env.PAYPAL_CLIENT_SECRET
  const urls = []
  t.mock.method(globalThis, 'fetch', async (url) => {
    urls.push(String(url))
    if (String(url).endsWith('/v1/oauth2/token')) return Response.json({ access_token: 'tok' })
    return order ? Response.json(order) : new Response('not found', { status: 404 })
  })
  t.after(() => {
    for (const [k, v] of [
      ['PAYPAL_CLIENT_ID', saved.id],
      ['PAYPAL_CLIENT_SECRET', saved.secret],
    ])
      if (v === undefined) delete process.env[k]
      else process.env[k] = v
  })
  return urls
}
const completed = (value, currency = 'USD') => ({
  id: ORDER,
  status: 'COMPLETED',
  purchase_units: [{ amount: { currency_code: currency, value }, payments: { captures: [{ status: 'COMPLETED' }] } }],
})

test('a PayPal order PayPal confirms for the exact total is saved as verified', async (t) => {
  const urls = withPaypal(t, completed(roomTotal.toFixed(2)))
  const res = await book(post({ ...room, payment: 'paypal', paypalOrderId: ORDER }))
  assert.equal(res.status, 201)
  assert.equal(fake.calls[0][1].paypalOrderId, ORDER)
  assert.equal(fake.calls[0][1].paymentStatus, 'verified')
  assert.deepEqual(urls, [
    'https://api-m.sandbox.paypal.com/v1/oauth2/token',
    `https://api-m.sandbox.paypal.com/v2/checkout/orders/${ORDER}`,
  ])
})

const refused = [
  ['an amount one dollar short', completed((roomTotal - 1).toFixed(2))],
  ['the wrong currency', completed(roomTotal.toFixed(2), 'EUR')],
  ['an order PayPal does not know', null],
]
for (const [what, order] of refused) {
  test(`a PayPal order with ${what} is refused and nothing is booked`, async (t) => {
    withPaypal(t, order)
    const res = await book(post({ ...room, payment: 'paypal', paypalOrderId: ORDER }))
    assert.equal(res.status, 402)
    assert.deepEqual(await res.json(), { error: 'PayPal payment could not be verified' })
    assert.deepEqual(fake.calls, [])
  })
}

test('without the PayPal secret the booking is kept but saved as "payment not yet verified"', async (t) => {
  const urls = withPaypal(t, completed(roomTotal.toFixed(2)), { secret: '' })
  const res = await book(post({ ...room, payment: 'paypal', paypalOrderId: ORDER }))
  assert.equal(res.status, 201)
  assert.equal(fake.calls[0][1].paymentStatus, 'unverified')
  assert.deepEqual(urls, [], 'PayPal is not called without a secret')
})

test('a PayPal order that already paid for someone else is refused', async (t) => {
  withPaypal(t, completed(roomTotal.toFixed(2)))
  fake.orderUsed = true
  const res = await book(post({ ...room, payment: 'paypal', paypalOrderId: ORDER }))
  assert.equal(res.status, 400)
  assert.deepEqual(await res.json(), { error: 'PayPal order already used' })
})

test('sold out answers 409 so the page can offer other dates', async () => {
  fake.soldOut = true
  const res = await book(post(room))
  assert.equal(res.status, 409)
  assert.deepEqual(await res.json(), { error: 'sold_out' })
})

test('booking lookup needs a well-formed reference and email', async () => {
  assert.equal((await lookup(post({ ref: 'XX-1', email: 'ana@example.com' }))).status, 404)
  assert.equal((await lookup(post({ ref: 'MB-ABC234', email: 'bad' }))).status, 404)
  assert.equal((await lookup(post('{'))).status, 404)
  assert.deepEqual(fake.calls, [])
  fake.found = { ref: 'MB-ABC234' }
  const res = await lookup(post({ ref: ' mb-abc234 ', email: 'ana@example.com' }))
  assert.equal(res.status, 200)
  assert.deepEqual(await res.json(), { booking: { ref: 'MB-ABC234' } })
  assert.deepEqual(fake.calls, [['findBooking', 'mb-abc234', 'ana@example.com']])
})

test('cancelling: 409 when it cannot be cancelled, otherwise the updated booking', async () => {
  fake.cancelled = false
  assert.equal((await cancel(post({ ref: 'MB-ABC234', email: 'ana@example.com' }))).status, 409)
  fake.cancelled = true
  fake.found = { ref: 'MB-ABC234', status: 'cancelled' }
  const res = await cancel(post({ ref: 'MB-ABC234', email: 'ana@example.com' }))
  assert.equal(res.status, 200)
  assert.equal((await res.json()).booking.status, 'cancelled')
  assert.equal((await cancel(post({ email: 'ana@example.com' }))).status, 404)
})

test('availability endpoints check their inputs and never cache', async () => {
  const ok = await stay(get('/api/availability/stay?in=2027-03-10&out=2027-03-12'))
  assert.equal(ok.status, 200)
  assert.equal(ok.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await ok.json(), { rooms: [{ slug: 'garden-casita', left: 2 }] })
  assert.equal((await stay(get('/api/availability/stay?in=2027-03-12&out=2027-03-10'))).status, 400)

  assert.equal((await roomMonth(get('/api/availability/room?slug=ocean-king&month=2027-03'))).status, 200)
  assert.equal((await roomMonth(get('/api/availability/room?slug=ocean-king&month=2027-13'))).status, 400)
  assert.equal((await roomMonth(get('/api/availability/room?slug=nope&month=2027-03'))).status, 400)

  assert.equal((await tourSlots(get('/api/availability/tour?slug=river-rafting&from=2027-03-04&days=500'))).status, 200)
  assert.deepEqual(fake.calls.at(-1), ['tourSlots', 'river-rafting', '2027-03-04', 42], 'days are capped at 42')
  assert.equal((await tourSlots(get('/api/availability/tour?slug=river-rafting&from=soon'))).status, 400)
})
