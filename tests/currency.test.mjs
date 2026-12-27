import { test } from 'node:test'
import assert from 'node:assert/strict'
import { convert, currencies, currencyForLanguageTag, isCurrency, RATES } from '../lib/currency.ts'

test('every display currency has a positive rate and US dollars is 1', () => {
  assert.deepEqual([...currencies], ['USD', 'JMD', 'CAD', 'EUR', 'GBP'])
  assert.equal(RATES.USD, 1)
  for (const c of currencies) assert.ok(RATES[c] > 0, c)
  assert.equal(convert(10, 'JMD'), 1595)
})

test('the browser region picks a sensible starting currency', () => {
  assert.equal(currencyForLanguageTag('en-JM'), 'JMD')
  assert.equal(currencyForLanguageTag('fr-CA'), 'CAD')
  assert.equal(currencyForLanguageTag('en-GB'), 'GBP')
  assert.equal(currencyForLanguageTag('fr-FR'), 'EUR')
  assert.equal(currencyForLanguageTag('es-ES'), 'EUR')
  assert.equal(currencyForLanguageTag('fr-MQ'), 'EUR')
  assert.equal(currencyForLanguageTag('es-MX'), 'USD')
  assert.equal(currencyForLanguageTag('en'), 'USD')
  assert.equal(currencyForLanguageTag(''), 'USD')
  assert.equal(currencyForLanguageTag(undefined), 'USD')
})

test('only known currency codes are accepted', () => {
  assert.equal(isCurrency('EUR'), true)
  assert.equal(isCurrency('eur'), false)
  assert.equal(isCurrency('BTC'), false)
  assert.equal(isCurrency(undefined), false)
})
