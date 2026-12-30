import { rateLimit } from '@/lib/auth'
import { claim, listMine } from '@/lib/guestBookings'
import { body, fail, handle, json, requireUser } from '@/lib/http'
import { validEmail } from '@/lib/validate'

export const dynamic = 'force-dynamic'

/** The signed-in guest's own bookings. */
export async function GET(req: Request) {
  return handle(async () => {
    const user = await requireUser(req)
    return json({ bookings: await listMine(user.id) })
  })
}

/** Adds a booking made signed out to the account: `{ ref, email }`, the same proof as "My booking". */
export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser(req)
    const b = await body(req)
    if (typeof b.ref !== 'string' || !/^MB-[A-Z0-9]{6}$/i.test(b.ref.trim()) || !validEmail(b.email))
      return fail('not_found', 404)
    await rateLimit(req, 'claim', 10)
    const booking = await claim(user.id, b.ref, b.email)
    return booking ? json({ booking }) : fail('not_found', 404)
  })
}
