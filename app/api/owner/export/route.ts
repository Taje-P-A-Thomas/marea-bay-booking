import { handle, requireOwner } from '@/lib/http'
import { exportCsv } from '@/lib/owner'
import { todayAtHotel } from '@/lib/dates'

export const dynamic = 'force-dynamic'

/** The bookings list as CSV, with the same filters as `?view=bookings`. */
export async function GET(req: Request) {
  return handle(async () => {
    const user = await requireOwner(req)
    const p = new URL(req.url).searchParams
    const csv = await exportCsv(
      { status: p.get('status'), kind: p.get('kind'), q: p.get('q'), samples: p.get('samples') },
      user.demo,
    )
    return new Response(csv, {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="marea-bay-bookings-${todayAtHotel()}.csv"`,
        'cache-control': 'no-store',
      },
    })
  })
}
