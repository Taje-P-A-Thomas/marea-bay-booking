import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addDays, eachNight, fmt, isISODate, monthDays, nightsBetween, toDate, todayAtHotel } from '../lib/dates.ts'
import { isHighSeason, nightlyRate, stayQuote, tourQuote } from '../lib/pricing.ts'

test('dates move by whole days across months, years and leap days', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(addDays('2028-02-28', 1), '2028-02-29')
  assert.equal(addDays('2027-03-01', -1), '2027-02-28')
  assert.equal(fmt(toDate('2026-07-04')), '2026-07-04')
  assert.equal(nightsBetween('2026-12-30', '2027-01-02'), 3)
  assert.deepEqual(eachNight('2026-12-30', '2027-01-02'), ['2026-12-30', '2026-12-31', '2027-01-01'])
  assert.deepEqual(eachNight('2026-05-01', '2026-05-01'), [])
})

test('only real YYYY-MM-DD dates are accepted', () => {
  assert.equal(isISODate('2026-12-26'), true)
  assert.equal(isISODate('2028-02-29'), true)
  assert.equal(isISODate('2027-02-29'), false)
  assert.equal(isISODate('2026-13-01'), false)
  assert.equal(isISODate('2026-1-1'), false)
  assert.equal(isISODate(20261226), false)
  assert.equal(isISODate(null), false)
})

test('month grids have the right number of days', () => {
  assert.equal(monthDays('2026-02').length, 28)
  assert.equal(monthDays('2028-02').length, 29)
  assert.equal(monthDays('2026-12').at(-1), '2026-12-31')
  assert.equal(monthDays('2026-04')[0], '2026-04-01')
})

test("'today' is the hotel's date in Jamaica, not the visitor's", (t) => {
  // 02:00 UTC on 1 Jan is still 31 Dec in Kingston (UTC-5).
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-01T02:00:00Z') })
  assert.equal(todayAtHotel(), '2026-12-31')
  t.mock.timers.setTime(Date.parse('2027-01-01T06:00:00Z'))
  assert.equal(todayAtHotel(), '2027-01-01')
})

test('high season runs 15 Dec to 15 Apr', () => {
  assert.equal(isHighSeason('2026-12-14'), false)
  assert.equal(isHighSeason('2026-12-15'), true)
  assert.equal(isHighSeason('2027-02-10'), true)
  assert.equal(isHighSeason('2027-04-15'), true)
  assert.equal(isHighSeason('2027-04-16'), false)
  assert.equal(isHighSeason('2027-07-01'), false)
})

test('nightly rates add 25% in high season and 15% on Friday and Saturday nights', () => {
  // 2027-07-07 is a Wednesday, 2027-07-09 a Friday, 2027-01-08 a Friday in high season.
  assert.equal(nightlyRate(200, '2027-07-07'), 200)
  assert.equal(nightlyRate(200, '2027-07-09'), 230)
  assert.equal(nightlyRate(200, '2027-07-10'), 230)
  assert.equal(nightlyRate(200, '2027-01-06'), 250)
  assert.equal(nightlyRate(200, '2027-01-08'), Math.round(200 * 1.25 * 1.15))
  assert.equal(nightlyRate(189, '2027-07-09'), Math.round(189 * 1.15))
})

test('a stay quote lists each night and adds 10% taxes', () => {
  const q = stayQuote(200, '2027-07-07', '2027-07-10')
  assert.deepEqual(
    q.nights.map((n) => [n.date, n.rate]),
    [
      ['2027-07-07', 200],
      ['2027-07-08', 200],
      ['2027-07-09', 230],
    ],
  )
  assert.equal(q.subtotal, 630)
  assert.equal(q.taxes, 63)
  assert.equal(q.total, 693)
})

test('a tour quote is price × guests plus 10% taxes', () => {
  assert.deepEqual(tourQuote(75, 3), { subtotal: 225, taxes: 23, total: 248 })
  assert.deepEqual(tourQuote(95, 1), { subtotal: 95, taxes: 10, total: 105 })
})

test('departure times convert from Jamaica time to the visitor clock', async () => {
  const { hotelTimeInZone } = await import('../lib/dates.ts')
  assert.equal(hotelTimeInZone('2027-01-08', '09:00', 'en-US', 'America/Jamaica'), null)
  assert.equal(hotelTimeInZone('2027-01-08', '09:00', 'en-US', 'America/Bogota'), null)
  assert.equal(hotelTimeInZone('2027-01-08', '09:00', 'en-US', 'Europe/London'), '2:00 PM')
  assert.equal(hotelTimeInZone('2027-07-08', '09:00', 'en-US', 'America/Toronto'), '10:00 AM')
  assert.equal(hotelTimeInZone('2027-01-08', '19:00', 'fr-FR', 'Europe/Paris'), '1:00')
})
