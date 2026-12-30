import { currentUser, DEMO_GUEST } from '@/lib/auth'
import { createBooking, PaypalOrderUsed, SoldOut } from '@/lib/db'
import { verifyPaypalOrder, type PaymentStatus } from '@/lib/paypalVerify'
import { stayQuote, tourQuote } from '@/lib/pricing'
import { bad, roomBySlug, tourBySlug, validEmail, validName, validStay, validTourSlot } from '@/lib/validate'

export async function POST(req: Request) {
  let b: Record<string, unknown>
  try {
    b = await req.json()
  } catch {
    return bad('Invalid JSON')
  }
  const guests = Number(b.guests)
  const lang = b.lang === 'es' || b.lang === 'fr' ? b.lang : 'en'
  if (!validName(b.name) || !validEmail(b.email)) return bad('Invalid name or email')
  // Signed in: the booking joins the account. The shared demo guest always books under its own
  // sample name and address, so nothing a visitor types there is shown to the next visitor.
  const user = await currentUser(req).catch(() => null)
  const demo = user?.demo === true
  const name = demo ? DEMO_GUEST.name : b.name.trim()
  const email = demo ? DEMO_GUEST.email : b.email.trim()
  const account = user ? { userId: user.id, keepLatest: demo ? 3 : undefined } : {}
  // Optional PayPal (sandbox) payment captured in the browser before booking.
  let paypalOrderId: string | null = null
  if (b.payment === 'paypal') {
    if (typeof b.paypalOrderId !== 'string' || !/^[A-Z0-9]{8,32}$/.test(b.paypalOrderId))
      return bad('Invalid PayPal order')
    paypalOrderId = b.paypalOrderId
  }
  // Asks PayPal whether the order really paid this booking's total before calling it paid.
  async function checkPayment(total: number): Promise<PaymentStatus | Response | null> {
    if (!paypalOrderId) return null
    const check = await verifyPaypalOrder(paypalOrderId, total)
    if (!check.ok) {
      console.warn(`PayPal order ${paypalOrderId} refused: ${check.reason}`)
      return bad('PayPal payment could not be verified', 402)
    }
    if (check.status === 'unverified')
      console.warn(`PayPal order ${paypalOrderId} saved as "payment not yet verified": ${check.reason}`)
    return check.status
  }
  try {
    if (b.kind === 'room') {
      const room = roomBySlug(String(b.item))
      if (!room) return bad('Unknown room')
      const err = validStay(b.checkIn, b.checkOut)
      if (err) return bad(err)
      if (!Number.isInteger(guests) || guests < 1 || guests > room.guests) return bad('Too many guests for this room')
      const paymentStatus = await checkPayment(stayQuote(room.price, b.checkIn as string, b.checkOut as string).total)
      if (paymentStatus instanceof Response) return paymentStatus
      const r = await createBooking({
        kind: 'room',
        item: room.slug,
        checkIn: b.checkIn as string,
        checkOut: b.checkOut as string,
        guests,
        name,
        email,
        lang,
        paypalOrderId,
        paymentStatus,
        ...account,
      })
      return Response.json(r, { status: 201 })
    }
    if (b.kind === 'tour') {
      const tour = tourBySlug(String(b.item))
      const err = validTourSlot(String(b.item), b.date, b.time)
      if (err || !tour) return bad(err || 'Unknown experience')
      if (!Number.isInteger(guests) || guests < 1 || guests > 8) return bad('1 to 8 guests per booking')
      const paymentStatus = await checkPayment(tourQuote(tour.price, guests).total)
      if (paymentStatus instanceof Response) return paymentStatus
      const r = await createBooking({
        kind: 'tour',
        item: tour.slug,
        date: b.date as string,
        time: b.time as string,
        guests,
        name,
        email,
        lang,
        paypalOrderId,
        paymentStatus,
        ...account,
      })
      return Response.json(r, { status: 201 })
    }
    return bad('Unknown booking type')
  } catch (e) {
    if (e instanceof SoldOut) return bad('sold_out', 409)
    if (e instanceof PaypalOrderUsed) return bad('PayPal order already used')
    console.error(e)
    return bad('Server error', 500)
  }
}
