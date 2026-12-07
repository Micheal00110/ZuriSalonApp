import { cookies } from 'next/headers'
import { getPayloadClient } from './payload'

const sessionCookie = 'app-session'

export function createAppAuth(collection: 'users') {
  async function currentUser() {
    const token = (await cookies()).get(sessionCookie)?.value
    if (!token) return null
    const payload = await getPayloadClient()
    const { user } = await payload.auth({ headers: new Headers({ Authorization: `JWT ${token}` }) })
    return user?.collection === collection ? user : null
  }

  async function signIn(email: string, password: string) {
    const payload = await getPayloadClient()
    const result = await payload.login({ collection, data: { email, password }, overrideAccess: false })
    if (!result.token || !result.exp) throw new Error('No app session returned')
    const store = await cookies()
    store.set(sessionCookie, result.token, {
      httpOnly: true, secure: process.env.NODE_ENV === 'production' || process.env.FIGMA === '1',
      sameSite: 'lax', path: '/', expires: new Date(result.exp * 1000),
    })
  }

  async function signOut() {
    (await cookies()).delete(sessionCookie)
  }
  return { currentUser, signIn, signOut }
}

export const appAuth = createAppAuth('users')
