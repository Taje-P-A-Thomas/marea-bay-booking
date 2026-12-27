import { test } from 'node:test'
import assert from 'node:assert/strict'
import { NextRequest } from 'next/server'
import { config, proxy } from '../proxy.ts'

const visit = (path, headers = {}) => proxy(new NextRequest(`https://marea.example${path}`, { headers }))
const where = (res) => new URL(res.headers.get('location')).pathname + new URL(res.headers.get('location')).search

test('paths that already have a language pass straight through', () => {
  for (const path of ['/en', '/es', '/fr', '/es/rooms/ocean-king', '/fr/stay', '/en/stay?in=2027-03-10']) {
    assert.equal(visit(path).headers.get('location'), null, path)
  }
})

test('browsers go to their first language the site speaks, else /en, keeping the path and query', () => {
  assert.equal(where(visit('/', { 'accept-language': 'es-ES,es;q=0.9' })), '/es')
  assert.equal(where(visit('/', { 'accept-language': 'fr-CA,fr;q=0.9,en;q=0.8' })), '/fr')
  assert.equal(
    where(visit('/rooms/ocean-king?x=1', { 'accept-language': 'de-DE,es;q=0.5,en;q=0.3' })),
    '/es/rooms/ocean-king?x=1',
  )
  assert.equal(where(visit('/', { 'accept-language': 'en-US,es;q=0.5' })), '/en')
  assert.equal(where(visit('/', { 'accept-language': 'ja-JP' })), '/en')
  assert.equal(where(visit('/manage')), '/en/manage')
})

test('a saved language choice wins over the browser', () => {
  assert.equal(where(visit('/', { 'accept-language': 'es', cookie: 'mb-lang=en' })), '/en')
  assert.equal(where(visit('/stay', { 'accept-language': 'en', cookie: 'mb-lang=es' })), '/es/stay')
  assert.equal(where(visit('/', { 'accept-language': 'es', cookie: 'mb-lang=fr' })), '/fr')
})

test('API routes, Next.js files and assets are not redirected', () => {
  const re = new RegExp(`^${config.matcher[0]}$`)
  assert.equal(re.test('/rooms/ocean-king'), true)
  assert.equal(re.test('/api/bookings'), false)
  assert.equal(re.test('/_next/static/x.js'), false)
  assert.equal(re.test('/icon-192.png'), false)
})
