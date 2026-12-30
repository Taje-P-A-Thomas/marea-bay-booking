import { handle, json, fail, requireOwner } from '@/lib/http'
import { daySheet, listBookings, occupancy } from '@/lib/owner'

export const dynamic = 'force-dynamic'

/** The owner's reads: `?view=day&date=`, `?view=occupancy&from=&days=`, `?view=bookings&status=&kind=&q=&page=`. */
export async function GET(req: Request) {
  return handle(async () => {
    const user = await requireOwner(req)
    const p = new URL(req.url).searchParams
    const view = p.get('view') || 'day'
    const mask = user.demo
    if (view === 'day') return json({ ...(await daySheet(p.get('date'), mask)), readOnly: user.demo })
    if (view === 'occupancy') return json(await occupancy(p.get('from'), p.get('days') ?? 14))
    if (view === 'bookings')
      return json(
        await listBookings(
          {
            status: p.get('status'),
            kind: p.get('kind'),
            q: p.get('q'),
            page: p.get('page'),
            samples: p.get('samples'),
          },
          mask,
        ),
      )
    return fail('bad_view')
  })
}
