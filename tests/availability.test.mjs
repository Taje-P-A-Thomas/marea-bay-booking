import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newRef, roomsLeftForStay, roomsLeftPerDay, tourSlotsLeft } from '../lib/availability.ts'
import { roomBySlug, rooms, tourBySlug } from '../lib/catalog.ts'

test('a stay is limited by its tightest night', () => {
  const casita = roomBySlug('garden-casita')
  const king = roomBySlug('ocean-king')
  const left = roomsLeftForStay(rooms, [
    { item: 'garden-casita', taken: 2 },
    { item: 'garden-casita', taken: 5 },
    { item: 'ocean-king', taken: 99 },
  ])
  assert.equal(left.length, rooms.length)
  assert.equal(left.find((r) => r.slug === 'garden-casita').left, casita.units - 5)
  assert.equal(left.find((r) => r.slug === 'ocean-king').left, 0, 'never below zero')
  for (const r of left.filter((r) => r.slug !== 'garden-casita' && r.slug !== 'ocean-king')) {
    assert.equal(r.left, roomBySlug(r.slug).units, 'untouched rooms are all free')
  }
  assert.ok(king.units > 0)
})

test('rooms left per day trims timestamps and clamps at zero', () => {
  const casita = roomBySlug('garden-casita')
  assert.deepEqual(
    roomsLeftPerDay(casita, [
      { day: '2027-03-01T00:00:00', taken: 0 },
      { day: '2027-03-02', taken: casita.units + 3 },
    ]),
    [
      { day: '2027-03-01', left: casita.units },
      { day: '2027-03-02', left: 0 },
    ],
  )
})

test('tour slots appear only on days the tour runs, with seats left', () => {
  const rafting = tourBySlug('river-rafting') // no Sunday departures
  // 2027-03-06 is a Saturday, 2027-03-07 a Sunday, 2027-03-08 a Monday.
  const slots = tourSlotsLeft(rafting, '2027-03-06', 3, [{ day: '2027-03-08', time: rafting.times[0], taken: 5 }])
  assert.deepEqual([...new Set(slots.map((s) => s.day))], ['2027-03-06', '2027-03-08'])
  assert.equal(slots.length, 2 * rafting.times.length)
  assert.equal(slots.find((s) => s.day === '2027-03-08' && s.time === rafting.times[0]).left, rafting.seats - 5)
  assert.equal(slots.find((s) => s.day === '2027-03-06').left, rafting.seats)
})

test('booking references look like MB- plus six unambiguous characters', () => {
  for (let i = 0; i < 100; i++) assert.match(newRef(), /^MB-[A-HJ-NP-Z2-9]{6}$/)
  assert.equal(
    newRef(() => 0),
    'MB-AAAAAA',
  )
})
