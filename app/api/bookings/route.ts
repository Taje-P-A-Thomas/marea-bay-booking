import { createBooking, SoldOut } from '@/lib/db'
import { bad, roomBySlug, tourBySlug, validEmail, validName, validStay, validTourSlot } from '@/lib/validate'

export async function POST(req: Request) {
  let b: Record<string, unknown>
  try {
    b = await req.json()
  } catch {
    return bad('Invalid JSON')
  }
  const guests = Number(b.guests)
  const lang = b.lang === 'es' ? 'es' : 'en'
  if (!validName(b.name) || !validEmail(b.email)) return bad('Invalid name or email')
  const name = b.name.trim()
  // Optional PayPal (sandbox) payment captured in the browser before booking.
  let paypalOrderId: string | null = null
  if (b.payment === 'paypal') {
    if (typeof b.paypalOrderId !== 'string' || !/^[A-Z0-9]{8,32}$/.test(b.paypalOrderId))
      return bad('Invalid PayPal order')
    paypalOrderId = b.paypalOrderId
  }
  try {
    if (b.kind === 'room') {
      const room = roomBySlug(String(b.item))
      if (!room) return bad('Unknown room')
      const err = validStay(b.checkIn, b.checkOut)
      if (err) return bad(err)
      if (!Number.isInteger(guests) || guests < 1 || guests > room.guests) return bad('Too many guests for this room')
      const r = await createBooking({
        kind: 'room',
        item: room.slug,
        checkIn: b.checkIn as string,
        checkOut: b.checkOut as string,
        guests,
        name,
        email: b.email,
        lang,
        paypalOrderId,
      })
      return Response.json(r, { status: 201 })
    }
    if (b.kind === 'tour') {
      const tour = tourBySlug(String(b.item))
      const err = validTourSlot(String(b.item), b.date, b.time)
      if (err || !tour) return bad(err || 'Unknown experience')
      if (!Number.isInteger(guests) || guests < 1 || guests > 8) return bad('1 to 8 guests per booking')
      const r = await createBooking({
        kind: 'tour',
        item: tour.slug,
        date: b.date as string,
        time: b.time as string,
        guests,
        name,
        email: b.email,
        lang,
        paypalOrderId,
      })
      return Response.json(r, { status: 201 })
    }
    return bad('Unknown booking type')
  } catch (e) {
    if (e instanceof SoldOut) return bad('sold_out', 409)
    console.error(e)
    return bad('Server error', 500)
  }
}
