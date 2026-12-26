import { test } from 'node:test'
import assert from 'node:assert/strict'
import { availabilityUrl, bookingBody, hasRoomFor, postBooking } from '../lib/bookingRequest.ts'
import { capturedOrderId, isPaypalEnabled, paypalOrder, paypalSdkUrl } from '../lib/paypal.ts'

const room = { kind: 'room', item: 'ocean-king', in: '2027-03-10', out: '2027-03-12', guests: 2 }
const tour = { kind: 'tour', item: 'river-rafting', date: '2027-03-11', time: '09:00', guests: 3 }
const guest = { name: 'Ana Ruiz', email: 'ana@example.com', locale: 'es' }

test('room and tour bookings send the fields the API expects', () => {
  assert.deepEqual(bookingBody(room, guest), {
    kind: 'room',
    item: 'ocean-king',
    checkIn: '2027-03-10',
    checkOut: '2027-03-12',
    guests: 2,
    name: 'Ana Ruiz',
    email: 'ana@example.com',
    lang: 'es',
  })
  assert.deepEqual(bookingBody(tour, { ...guest, locale: 'en' }), {
    kind: 'tour',
    item: 'river-rafting',
    date: '2027-03-11',
    time: '09:00',
    guests: 3,
    name: 'Ana Ruiz',
    email: 'ana@example.com',
    lang: 'en',
  })
})

test('a PayPal order id marks the booking as paid', () => {
  const body = bookingBody(room, guest, '5O190127TN364715T')
  assert.equal(body.payment, 'paypal')
  assert.equal(body.paypalOrderId, '5O190127TN364715T')
  assert.equal('payment' in bookingBody(room, guest), false)
})

function fakeFetch(status, json) {
  const calls = []
  const fn = async (url, init) => {
    calls.push({ url, init })
    return new Response(JSON.stringify(json), { status, headers: { 'content-type': 'application/json' } })
  }
  return { fn, calls }
}

test('postBooking POSTs JSON to /api/bookings and returns the booking', async () => {
  const { fn, calls } = fakeFetch(201, { ref: 'MB-ABC234', total: 600 })
  const out = await postBooking(bookingBody(room, guest), fn)
  assert.deepEqual(out, { status: 'ok', booking: { ref: 'MB-ABC234', total: 600 } })
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, '/api/bookings')
  assert.equal(calls[0].init.method, 'POST')
  assert.equal(calls[0].init.headers['content-type'], 'application/json')
  assert.deepEqual(JSON.parse(calls[0].init.body), bookingBody(room, guest))
})

test('postBooking tells sold out (409) apart from other errors', async () => {
  assert.deepEqual(await postBooking(bookingBody(room, guest), fakeFetch(409, { error: 'sold_out' }).fn), {
    status: 'sold',
  })
  assert.deepEqual(await postBooking(bookingBody(room, guest), fakeFetch(500, { error: 'x' }).fn), { status: 'error' })
  assert.deepEqual(await postBooking(bookingBody(room, guest), fakeFetch(400, { error: 'x' }).fn), { status: 'error' })
})

test('the still-free check asks the right availability endpoint', () => {
  assert.equal(availabilityUrl(room), '/api/availability/stay?in=2027-03-10&out=2027-03-12')
  assert.equal(availabilityUrl(tour), '/api/availability/tour?slug=river-rafting&from=2027-03-11&days=1')
})

test('the still-free check reads rooms and seats left', () => {
  assert.equal(hasRoomFor(room, { rooms: [{ slug: 'ocean-king', left: 1 }] }), true)
  assert.equal(hasRoomFor(room, { rooms: [{ slug: 'ocean-king', left: 0 }] }), false)
  assert.equal(hasRoomFor(room, { rooms: [] }), true, 'unknown: let the booking decide')
  assert.equal(hasRoomFor(tour, { slots: [{ day: '2027-03-11', time: '09:00', left: 3 }] }), true)
  assert.equal(hasRoomFor(tour, { slots: [{ day: '2027-03-11', time: '09:00', left: 2 }] }), false)
  assert.equal(hasRoomFor(tour, { slots: [{ day: '2027-03-11', time: '13:00', left: 0 }] }), true)
})

test('PayPal sandbox: on only with a client ID; orders in USD with two decimals', () => {
  assert.equal(isPaypalEnabled(''), false)
  assert.equal(isPaypalEnabled(' id '), true)
  const url = new URL(paypalSdkUrl('a b'))
  assert.equal(url.searchParams.get('client-id'), 'a b')
  assert.equal(url.searchParams.get('currency'), 'USD')
  const order = paypalOrder('Marea Bay · ' + 'x'.repeat(200), 693)
  assert.equal(order.intent, 'CAPTURE')
  assert.equal(order.purchase_units[0].description.length, 127)
  assert.deepEqual(order.purchase_units[0].amount, { currency_code: 'USD', value: '693.00' })
  assert.equal(capturedOrderId({ status: 'COMPLETED', id: 'ABC12345' }), 'ABC12345')
  assert.equal(capturedOrderId({ status: 'APPROVED', id: 'ABC12345' }), null)
  assert.equal(capturedOrderId(undefined), null)
})
