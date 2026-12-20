import { tourSlots } from '@/lib/db'
import { tourBySlug } from '@/lib/catalog'
import { isISODate } from '@/lib/dates'
import { bad } from '@/lib/validate'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const u = new URL(req.url)
  const slug = u.searchParams.get('slug') || ''
  const from = u.searchParams.get('from') || ''
  const days = Math.min(42, Math.max(1, Number(u.searchParams.get('days') || 14)))
  if (!tourBySlug(slug) || !isISODate(from)) return bad('Invalid request')
  return Response.json({ slots: await tourSlots(slug, from, days) }, { headers: { 'cache-control': 'no-store' } })
}
