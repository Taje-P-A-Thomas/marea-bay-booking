import { roomMonth } from '@/lib/db'
import { roomBySlug } from '@/lib/catalog'
import { bad } from '@/lib/validate'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const u = new URL(req.url)
  const slug = u.searchParams.get('slug') || ''
  const month = u.searchParams.get('month') || ''
  if (!roomBySlug(slug) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return bad('Invalid request')
  return Response.json({ days: await roomMonth(slug, month) }, { headers: { 'cache-control': 'no-store' } })
}
