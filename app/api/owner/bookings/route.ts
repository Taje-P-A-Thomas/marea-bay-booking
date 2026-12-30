import { body, fail, handle, json, requireOwner, requireWriter } from '@/lib/http'
import { ChangeRefused, ownerCancel, ownerModify, SoldOut } from '@/lib/ownerChanges'

export const dynamic = 'force-dynamic'

/** `{ action: 'cancel', ref }` or `{ action: 'modify', ref, checkIn?, checkOut?, date?, time?, guests? }`. */
export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireOwner(req)
    requireWriter(user)
    const b = await body(req)
    if (typeof b.ref !== 'string' || !/^MB-[A-Z0-9]{6}$/i.test(b.ref.trim())) return fail('not_found', 404)
    try {
      if (b.action === 'cancel') return json({ cancelled: await ownerCancel(b.ref) })
      if (b.action === 'modify') return json({ modified: await ownerModify(b.ref, b) })
      return fail('bad_action')
    } catch (e) {
      if (e instanceof SoldOut) return fail('sold_out', 409)
      if (e instanceof ChangeRefused) return fail(e.code, e.code === 'not_found' ? 404 : 409)
      throw e
    }
  })
}
