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
  const rawServiceInterests: unknown = input?.serviceInterests ?? []
  const phoneContactConsent = input?.phoneContactConsent === true
  const phone = typeof input?.phone === 'string' ? input.phone.trim() : ''
  if (!['register', 'login'].includes(input?.intent) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || password.length < 8 || password.length > 128) {
    return Response.json({ error: 'Enter a valid email and a password of 8–128 characters.' }, { status: 400 })
  }
  if (invitedByCode && !/^[0-9a-f-]{36}$/.test(invitedByCode)) return Response.json({ error: 'Check the invitation code.' }, { status: 400 })
  if (input.intent === 'register' && (!Array.isArray(rawServiceInterests) || rawServiceInterests.length > 3 || rawServiceInterests.some((interest) => !['Hair', 'Nails', 'Spa'].includes(interest)) || new Set(rawServiceInterests).size !== rawServiceInterests.length)) {
    return Response.json({ error: 'Choose valid service interests.' }, { status: 400 })
  }
  if (input.intent === 'register' && phoneContactConsent && !/^\+[1-9]\d{7,14}$/.test(phone)) return Response.json({ error: 'Enter a valid international phone number to opt in to phone contact.' }, { status: 400 })
  const serviceInterests = rawServiceInterests as Array<'Hair' | 'Nails' | 'Spa'>
  try {
    if (input.intent === 'register') {
      const payload = await getPayloadClient()
      await payload.create({ collection: 'users', data: { email, password, serviceInterests, ...(phoneContactConsent ? { phone, phoneContactConsent: true } : {}), ...(invitedByCode ? { invitedByCode } : {}) }, overrideAccess: false })
    }
    await appAuth.signIn(email, password)
    return Response.json({ ok: true })
  } catch {
    return Response.json({ error: input.intent === 'register' ? 'Could not create this account. If you already have one, sign in.' : 'Could not sign in. Check your email and password.' }, { status: 400 })
  }
}
