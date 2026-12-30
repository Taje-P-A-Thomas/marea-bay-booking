// The booking calls the browser makes, as plain functions so they can be tested without a page.
import type { Locale } from './catalog'

export type BookingParams =
  | { kind: 'room'; item: string; in: string; out: string; guests: number }
  | { kind: 'tour'; item: string; date: string; time: string; guests: number }

export type Guest = { name: string; email: string; locale: Locale }

// Same booking call for both ways to pay; a PayPal order id marks it as paid.
export function bookingBody(p: BookingParams, g: Guest, paypalOrderId?: string) {
  const base =
    p.kind === 'room'
      ? {
          kind: 'room',
          item: p.item,
          checkIn: p.in,
          checkOut: p.out,
          guests: p.guests,
          name: g.name,
          email: g.email,
          lang: g.locale,
        }
      : {
          kind: 'tour',
          item: p.item,
          date: p.date,
          time: p.time,
          guests: p.guests,
          name: g.name,
          email: g.email,
          lang: g.locale,
        }
  return paypalOrderId ? { ...base, payment: 'paypal', paypalOrderId } : base
}

export type BookingResult = {
  ref: string
  total: number
  paid?: boolean
  paymentStatus?: 'verified' | 'unverified' | null
  paypalOrderId?: string | null
}

/**
 * Posts the booking (with the session token when signed in, so it joins the account).
 * 409 means someone took the last spot; any other failure is an error.
 */
export async function postBooking(
  body: ReturnType<typeof bookingBody>,
  fetchImpl: typeof fetch = fetch,
  token?: string | null,
): Promise<{ status: 'ok'; booking: BookingResult } | { status: 'sold' } | { status: 'error' }> {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (token) headers.authorization = `Bearer ${token}`
  const r = await fetchImpl('/api/bookings', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
  if (r.status === 409) return { status: 'sold' }
  if (!r.ok) return { status: 'error' }
  return { status: 'ok', booking: await r.json() }
}

/** Where to check the spot is still free before PayPal takes a (sandbox) payment. */
export function availabilityUrl(p: BookingParams) {
  return p.kind === 'room'
    ? `/api/availability/stay?in=${p.in}&out=${p.out}`
    : `/api/availability/tour?slug=${encodeURIComponent(p.item)}&from=${p.date}&days=1`
}

/** Reads that availability answer; when the item is missing from it, lets the booking itself decide. */
export function hasRoomFor(p: BookingParams, j: unknown) {
  const left =
    p.kind === 'room'
      ? ((j as { rooms: { slug: string; left: number }[] }).rooms.find((x) => x.slug === p.item)?.left ?? 1)
      : ((j as { slots: { day: string; time: string; left: number }[] }).slots.find(
          (x) => x.day === p.date && x.time === p.time,
        )?.left ?? p.guests)
  return left >= (p.kind === 'room' ? 1 : p.guests)
}
