// In-memory stand-in for lib/db.ts used by the API route tests. Each test sets `fake.next*`
// to decide what the "database" answers, and reads `fake.calls` to see what the route asked for.
export class SoldOut extends Error {}
export class PaypalOrderUsed extends Error {}

export const fake = {
  calls: [],
  nextBooking: { ref: 'MB-TEST22', total: 100, paid: false, paypalOrderId: null },
  soldOut: false,
  orderUsed: false,
  found: null,
  cancelled: true,
  reset() {
    this.calls = []
    this.nextBooking = { ref: 'MB-TEST22', total: 100, paid: false, paypalOrderId: null }
    this.soldOut = false
    this.orderUsed = false
    this.found = null
    this.cancelled = true
  },
}

export async function createBooking(b) {
  fake.calls.push(['createBooking', b])
  if (fake.soldOut) throw new SoldOut()
  if (fake.orderUsed) throw new PaypalOrderUsed()
  return fake.nextBooking
}
export async function stayAvailability(checkIn, checkOut) {
  fake.calls.push(['stayAvailability', checkIn, checkOut])
  return [{ slug: 'garden-casita', left: 2 }]
}
export async function roomMonth(slug, month) {
  fake.calls.push(['roomMonth', slug, month])
  return []
}
export async function tourSlots(slug, from, days) {
  fake.calls.push(['tourSlots', slug, from, days])
  return []
}
export async function findBooking(ref, email) {
  fake.calls.push(['findBooking', ref, email])
  return fake.found
}
export async function cancelBooking(ref, email) {
  fake.calls.push(['cancelBooking', ref, email])
  return fake.cancelled
}
