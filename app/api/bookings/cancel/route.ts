import { cancelBooking, findBooking } from '@/lib/db'
import { bad, validEmail } from '@/lib/validate'

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}))
  if (typeof b.ref !== 'string' || !validEmail(b.email)) return bad('not_found', 404)
  const ok = await cancelBooking(b.ref.trim(), b.email.trim())
  if (!ok) return bad('cannot_cancel', 409)
  return Response.json({ booking: await findBooking(b.ref.trim(), b.email.trim()) })
}
