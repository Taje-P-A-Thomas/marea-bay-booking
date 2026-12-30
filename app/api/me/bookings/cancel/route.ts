import { cancelMine } from '@/lib/guestBookings'
import { body, fail, handle, json, requireUser } from '@/lib/http'

export const dynamic = 'force-dynamic'

/** Cancels one of the signed-in guest's own bookings: `{ ref }`. */
export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser(req)
    const b = await body(req)
    if (typeof b.ref !== 'string') return fail('not_found', 404)
    const booking = await cancelMine(user.id, b.ref)
    return booking ? json({ booking }) : fail('cannot_cancel', 409)
  })
}
