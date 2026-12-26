import { findBooking } from '@/lib/db'
import { bad, validEmail } from '@/lib/validate'

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}))
  if (typeof b.ref !== 'string' || !/^MB-[A-Z0-9]{6}$/i.test(b.ref.trim()) || !validEmail(b.email))
    return bad('not_found', 404)
  const found = await findBooking(b.ref.trim(), b.email.trim())
  return found ? Response.json({ booking: found }) : bad('not_found', 404)
}
