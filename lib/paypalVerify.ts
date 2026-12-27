// Server-side check of a PayPal order before a booking is marked as paid.
// The browser captures the order; the server then asks PayPal itself whether that order is
// really COMPLETED for the booking's exact total in US dollars, so a made-up order id can't
// mark a booking as paid.

export type PaymentStatus = 'verified' | 'unverified'

export type PaypalCheck = { ok: true; status: PaymentStatus; reason?: string } | { ok: false; reason: string }

type Env = Record<string, string | undefined>

/** PayPal's REST API host: the test sandbox unless PAYPAL_ENV is "live". */
export function paypalApiBase(env: Env = process.env) {
  return (env.PAYPAL_ENV || '').trim().toLowerCase() === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com'
}

/** The client ID and secret the server needs to ask PayPal about an order, or null when not set up. */
export function paypalCredentials(env: Env = process.env) {
  const clientId = (env.PAYPAL_CLIENT_ID || env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || '').trim()
  const secret = (env.PAYPAL_CLIENT_SECRET || '').trim()
  return clientId && secret ? { clientId, secret } : null
}

type Order = {
  id?: unknown
  status?: unknown
  purchase_units?: {
    amount?: { currency_code?: unknown; value?: unknown }
    payments?: { captures?: { status?: unknown }[] }
  }[]
}

/** Checks PayPal's answer for an order against the booking total (whole US dollars). */
export function orderMatches(order: Order, orderId: string, total: number): string | null {
  if (order.id !== orderId) return 'order id does not match'
  if (order.status !== 'COMPLETED') return `order status is ${String(order.status)}`
  const unit = order.purchase_units?.[0]
  if (!unit || order.purchase_units!.length !== 1) return 'expected exactly one purchase unit'
  if (unit.amount?.currency_code !== 'USD') return 'currency is not USD'
  if (unit.amount?.value !== total.toFixed(2)) return 'amount does not match the booking total'
  const captures = unit.payments?.captures
  if (captures && !captures.some((c) => c.status === 'COMPLETED')) return 'no completed capture'
  return null
}

/**
 * Asks PayPal about `orderId` and compares it with the booking `total`.
 * - verified: PayPal confirms a completed payment for exactly this total.
 * - unverified: the server can't ask PayPal (no secret set, PayPal unreachable or erroring), so
 *   the booking is kept but not marked as paid, for the owner to check.
 * - rejected (ok: false): PayPal answered and the order doesn't pay for this booking.
 */
export async function verifyPaypalOrder(
  orderId: string,
  total: number,
  { env = process.env, fetchImpl = fetch }: { env?: Env; fetchImpl?: typeof fetch } = {},
): Promise<PaypalCheck> {
  const creds = paypalCredentials(env)
  if (!creds) return { ok: true, status: 'unverified', reason: 'PAYPAL_CLIENT_SECRET is not set' }
  const base = paypalApiBase(env)
  const signal = AbortSignal.timeout(8000)
  try {
    const tokenRes = await fetchImpl(`${base}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        authorization: `Basic ${Buffer.from(`${creds.clientId}:${creds.secret}`).toString('base64')}`,
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
      signal,
    })
    if (!tokenRes.ok) return { ok: true, status: 'unverified', reason: `PayPal sign-in failed (${tokenRes.status})` }
    const { access_token: token } = (await tokenRes.json()) as { access_token?: string }
    if (!token) return { ok: true, status: 'unverified', reason: 'PayPal gave no access token' }
    const orderRes = await fetchImpl(`${base}/v2/checkout/orders/${encodeURIComponent(orderId)}`, {
      headers: { authorization: `Bearer ${token}` },
      signal,
    })
    if (orderRes.status === 404) return { ok: false, reason: 'PayPal has no such order' }
    if (!orderRes.ok)
      return { ok: true, status: 'unverified', reason: `PayPal order lookup failed (${orderRes.status})` }
    const problem = orderMatches((await orderRes.json()) as Order, orderId, total)
    return problem ? { ok: false, reason: problem } : { ok: true, status: 'verified' }
  } catch (e) {
    return { ok: true, status: 'unverified', reason: `PayPal could not be reached (${(e as Error).name})` }
  }
}
