import { currentUser, EmailTaken, rateLimit, signIn, signInDemo, signOut, signUp } from '@/lib/auth'
import { seedDemoGuest } from '@/lib/guestBookings'
import { body, fail, handle, json } from '@/lib/http'
import { signUpProblem } from '@/lib/passwords'

export const dynamic = 'force-dynamic'

/** Who is signed in (or `{ user: null }`). */
export async function GET(req: Request) {
  return handle(async () => json({ user: await currentUser(req) }))
}

/** `{ action: 'signup' | 'signin' | 'demo' | 'signout', … }` */
export async function POST(req: Request) {
  return handle(async () => {
    const b = await body(req)
    if (b.action === 'signout') {
      await signOut(req)
      return json({ ok: true })
    }
    if (b.action === 'demo') {
      await rateLimit(req, 'demo', 20)
      const out = await signInDemo(b.as === 'owner' ? 'owner' : 'guest')
      await seedDemoGuest(out.user)
      return json(out)
    }
    if (b.action === 'signup') {
      const problem = signUpProblem(b)
      if (problem) return fail(`bad_${problem}`)
      await rateLimit(req, 'signup', 5)
      try {
        return json(
          await signUp({ name: b.name as string, email: b.email as string, password: b.password as string }),
          201,
        )
      } catch (e) {
        if (e instanceof EmailTaken) return fail('email_taken', 409)
        throw e
      }
    }
    if (b.action === 'signin') {
      if (typeof b.email !== 'string' || typeof b.password !== 'string' || !b.email || !b.password)
        return fail('bad_credentials', 400)
      await rateLimit(req, 'signin', 10)
      const out = await signIn(b.email, b.password)
      return out ? json(out) : fail('wrong_password', 401)
    }
    return fail('bad_action')
  })
}
