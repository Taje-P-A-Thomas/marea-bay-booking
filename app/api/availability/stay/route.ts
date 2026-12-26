import { stayAvailability } from '@/lib/db'
import { bad, validStay } from '@/lib/validate'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const u = new URL(req.url)
  const checkIn = u.searchParams.get('in')
  const checkOut = u.searchParams.get('out')
  const err = validStay(checkIn, checkOut)
  if (err) return bad(err)
  return Response.json(
    { rooms: await stayAvailability(checkIn!, checkOut!) },
    { headers: { 'cache-control': 'no-store' } },
  )
}
