import { body, fail, handle, json, requireOwner, requireWriter } from '@/lib/http'
import { ChangeRefused, createBlock, deleteBlock, listBlocks } from '@/lib/ownerChanges'

export const dynamic = 'force-dynamic'

/** Rooms taken out of sale that haven't ended yet. */
export async function GET(req: Request) {
  return handle(async () => {
    await requireOwner(req)
    return json({ blocks: await listBlocks() })
  })
}

/** `{ item, start, end, units, reason }`: blocks rooms (end is the morning after the last night). */
export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireOwner(req)
    requireWriter(user)
    const b = await body(req)
    try {
      return json(
        {
          block: await createBlock(
            { item: b.item, start: b.start, end: b.end, units: b.units, reason: b.reason },
            user.id,
          ),
        },
        201,
      )
    } catch (e) {
      if (e instanceof ChangeRefused) return fail(e.code, 409)
      throw e
    }
  })
}

/** `?id=`: puts the rooms back on sale. */
export async function DELETE(req: Request) {
  return handle(async () => {
    const user = await requireOwner(req)
    requireWriter(user)
    try {
      await deleteBlock(new URL(req.url).searchParams.get('id'))
      return json({ ok: true })
    } catch (e) {
      if (e instanceof ChangeRefused) return fail(e.code, 404)
      throw e
    }
  })
}
