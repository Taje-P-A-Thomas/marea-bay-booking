import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { validEmail, validName, validStay, validTourSlot } from '../lib/validate.ts'
import { tourBySlug } from '../lib/catalog.ts'

// Freeze "now" at noon in Kingston on Wednesday 3 March 2027.
beforeEach((t) => t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-03-03T17:00:00Z') }))

test('stays: real dates, not in the past, within a year, 1 to 14 nights', () => {
  assert.equal(validStay('2027-03-03', '2027-03-04'), null, 'tonight is fine')
  assert.equal(validStay('2027-03-10', '2027-03-24'), null)
  assert.equal(validStay('2027-03-02', '2027-03-04'), 'Check-in is in the past')
  assert.equal(validStay('2028-03-04', '2028-03-05'), 'Too far ahead')
  assert.equal(validStay('2027-03-10', '2027-03-10'), 'Stays are 1 to 14 nights')
  assert.equal(validStay('2027-03-10', '2027-03-25'), 'Stays are 1 to 14 nights')
  assert.equal(validStay('2027-03-10', '2027-03-09'), 'Stays are 1 to 14 nights')
  assert.equal(validStay('2027-02-30', '2027-03-05'), 'Invalid dates')
  assert.equal(validStay(null, undefined), 'Invalid dates')
})

test('emails and names', () => {
  assert.equal(validEmail('guest@example.com'), true)
  assert.equal(validEmail('no-at-sign.example.com'), false)
  assert.equal(validEmail('two words@example.com'), false)
  assert.equal(validEmail(`${'a'.repeat(120)}@example.com`), false)
  assert.equal(validEmail(42), false)
  assert.equal(validName('Jo'), true)
  assert.equal(validName(' J '), false)
  assert.equal(validName('x'.repeat(81)), false)
  assert.equal(validName(undefined), false)
})

test('tour departures: known tour, listed time, from tomorrow, on a running day', () => {
  const rafting = tourBySlug('river-rafting') // Monday to Saturday
  const time = rafting.times[0]
  assert.equal(validTourSlot('river-rafting', '2027-03-04', time), null)
  assert.equal(validTourSlot('nope', '2027-03-04', time), 'Unknown experience')
  assert.equal(validTourSlot('river-rafting', '2027-03-04', '23:59'), 'Invalid departure')
  assert.equal(validTourSlot('river-rafting', 'tomorrow', time), 'Invalid departure')
  assert.equal(validTourSlot('river-rafting', '2027-03-03', time), 'Pick a date from tomorrow onwards')
  assert.equal(validTourSlot('river-rafting', '2027-12-01', time), 'Pick a date from tomorrow onwards')
  assert.equal(validTourSlot('river-rafting', '2027-03-07', time), 'No departure that day')
})
