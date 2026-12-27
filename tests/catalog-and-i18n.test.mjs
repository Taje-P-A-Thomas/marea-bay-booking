import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rooms, tours, roomBySlug, tourBySlug } from '../lib/catalog.ts'
import { dict, isLocale, locales, longDate, money, t } from '../lib/i18n.ts'

test('rooms and tours have unique slugs and sensible numbers', () => {
  for (const list of [rooms, tours]) {
    const slugs = list.map((x) => x.slug)
    assert.equal(new Set(slugs).size, slugs.length)
    for (const s of slugs) assert.match(s, /^[a-z0-9-]+$/)
  }
  // Twenty rooms on the cove, as the site says.
  assert.equal(
    rooms.reduce((n, r) => n + r.units, 0),
    20,
  )
  for (const r of rooms) assert.ok(r.price > 0 && r.guests >= 1 && r.guests <= 12)
  for (const tr of tours) {
    assert.ok(tr.price > 0 && tr.seats > 0)
    assert.ok(tr.days.length > 0 && tr.days.every((d) => d >= 0 && d <= 6))
    assert.ok(tr.times.every((x) => /^\d{2}:\d{2}$/.test(x)))
  }
  assert.equal(roomBySlug('nope'), undefined)
  assert.equal(tourBySlug(tours[0].slug), tours[0])
})

test('every room and tour has English, Spanish and French text', () => {
  for (const item of [...rooms, ...tours]) {
    for (const key of ['name', 'blurb']) {
      assert.ok(item[key].en.length > 0, `${item.slug} ${key} en`)
      assert.ok(item[key].es.length > 0, `${item.slug} ${key} es`)
      assert.ok(item[key].fr.length > 0, `${item.slug} ${key} fr`)
    }
  }
})

test('Spanish and French dictionaries have the same keys as English', () => {
  const shape = (o) =>
    Object.fromEntries(
      Object.entries(o).map(([k, v]) => [
        k,
        typeof v === 'function'
          ? 'fn'
          : Array.isArray(v)
            ? `array:${v.length}`
            : v && typeof v === 'object'
              ? shape(v)
              : typeof v,
      ]),
    )
  assert.deepEqual(shape(dict.es), shape(dict.en))
  assert.deepEqual(shape(dict.fr), shape(dict.en))
})

test('locales', () => {
  assert.deepEqual(locales, ['en', 'es', 'fr'])
  assert.equal(isLocale('es'), true)
  assert.equal(isLocale('fr'), true)
  assert.equal(isLocale('de'), false)
  assert.equal(t('fr'), dict.fr)
  assert.equal(t('es'), dict.es)
})

test('counts are singular and plural in both languages', () => {
  assert.equal(t('en').search.nights(1), '1 night')
  assert.equal(t('en').search.nights(3), '3 nights')
  assert.equal(t('en').tours.seatsLeft(0), 'Full')
  assert.equal(t('en').tours.seatsLeft(1), '1 seat left')
  assert.equal(t('en').rooms.left(0), 'Sold out')
  assert.equal(t('en').rooms.left(2), 'Only 2 left')
  assert.equal(t('en').rooms.left(5), '5 available')
  assert.notEqual(t('es').search.nights(1), t('es').search.nights(2).replace('2', '1'))
})

test('money is whole US dollars by default in each language', () => {
  assert.equal(money(1234, 'en'), '$1,234')
  // Latin American Spanish writes the currency as "USD 1,234".
  assert.match(money(1234, 'es'), /^(USD|US\$|\$)\s?1[.,]234$/)
  assert.doesNotMatch(money(1234.6, 'en'), /\./)
  assert.match(money(1234, 'fr'), /^1\s234\s\$US$/)
})

test('other currencies show an approximate conversion', () => {
  assert.match(money(100, 'en', 'JMD'), /^≈ JMD\s?15,950$/)
  assert.match(money(100, 'en', 'EUR'), /^≈ €94$/)
  assert.match(money(100, 'fr', 'EUR'), /^≈ 94\s€$/)
  assert.match(money(100, 'en', 'GBP'), /^≈ £78$/)
  assert.match(money(100, 'en', 'CAD'), /^≈ CA\$144$/)
})

test('long dates read the same calendar day in both languages', () => {
  assert.equal(longDate('2027-01-08', 'en'), 'Fri, Jan 8')
  const es = longDate('2027-01-08', 'es').toLowerCase()
  assert.ok(es.includes('8') && es.includes('ene'), es)
  const fr = longDate('2027-01-08', 'fr').toLowerCase()
  assert.ok(fr.includes('8') && fr.includes('janv'), fr)
})
