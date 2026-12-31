import { NextResponse, type NextRequest } from 'next/server'
import { adminEmailFor } from '@/lib/admin-auth'

// Guards the admin area. Customer account pages check the session themselves
// (they need the database, which the pages already read).
export async function proxy(request: NextRequest) {
  // Cloudflare Access signs the admin in; anyone else is sent home
  const token = request.headers.get('cf-access-jwt-assertion') ?? request.cookies.get('CF_Authorization')?.value
  const admin = await adminEmailFor(request.headers.get('host'), token)
  return admin ? NextResponse.next({ request }) : NextResponse.redirect(new URL('/', request.url))
}

export const config = {
  matcher: ['/admin/:path*'],
}
