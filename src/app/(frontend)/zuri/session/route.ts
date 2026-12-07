import { appAuth } from '@/lib/app-auth'
import { getPayloadClient } from '@/lib/payload'

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site' || !request.headers.get('content-type')?.startsWith('application/json')) {
    return Response.json({ error: 'Unsupported request.' }, { status: 403 })
  }
  const input = await request.json().catch(() => null)
  if (input?.intent === 'logout') {
    await appAuth.signOut()
    return Response.json({ ok: true })
  }
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : ''
  const password = typeof input?.password === 'string' ? input.password : ''
  const invitedByCode = typeof input?.invite === 'string' ? input.invite.trim().toLowerCase() : ''
  if (!['register', 'login'].includes(input?.intent) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || password.length < 8 || password.length > 128) {
    return Response.json({ error: 'Enter a valid email and a password of 8–128 characters.' }, { status: 400 })
  }
  if (invitedByCode && !/^[0-9a-f-]{36}$/.test(invitedByCode)) return Response.json({ error: 'Check the invitation code.' }, { status: 400 })
  try {
    if (input.intent === 'register') {
      const payload = await getPayloadClient()
      await payload.create({ collection: 'users', data: { email, password, ...(invitedByCode ? { invitedByCode } : {}) }, overrideAccess: false })
    }
    await appAuth.signIn(email, password)
    return Response.json({ ok: true })
  } catch {
    return Response.json({ error: input.intent === 'register' ? 'Could not create this account. If you already have one, sign in.' : 'Could not sign in. Check your email and password.' }, { status: 400 })
  }
}
