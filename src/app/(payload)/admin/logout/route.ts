import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'

// Route the Payload logout endpoint through the custom session-clearing API
// and return to the public site instead of the admin login page.
export function GET(request: NextRequest) {
  // Next standalone constructs nextUrl from its internal listener. Gatekeeper
  // rewrites Host to the viewer hostname before invoking the Lambda.
  const host = request.headers.get('host')
  const viewerOrigin = host ? `${request.nextUrl.protocol}//${host}` : undefined
  const origin = process.env.NEXT_PUBLIC_SITE_URL || viewerOrigin || 'http://localhost:3000'
  const logoutRedirect = new URL('/', origin).toString()

  // Logout is a collection endpoint, so its path uses the Admins collection slug.
  redirect(`/api/admins/sso/logout?redirect=${encodeURIComponent(logoutRedirect)}`)
}
