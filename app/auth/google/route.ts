import { NextRequest, NextResponse } from 'next/server'
import { randomToken, safeRedirectPath } from '@/lib/auth'

// Step 1 of Google sign-in: send the visitor to Google. Google sends them back
// to /auth/callback with a code.
export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID
  if (!clientId) {
    return NextResponse.redirect(new URL('/account/login?error=google_unavailable', req.nextUrl.origin))
  }

  // `state` ties Google's reply to this browser so a reply can't be forged
  const state = randomToken()
  const redirectTo = safeRedirectPath(req.nextUrl.searchParams.get('redirect'))

  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  url.searchParams.set('client_id', clientId)
  url.searchParams.set('redirect_uri', `${req.nextUrl.origin}/auth/callback`)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('scope', 'openid email profile')
  url.searchParams.set('state', state)
  url.searchParams.set('prompt', 'select_account')

  const response = NextResponse.redirect(url)
  response.cookies.set('rb_oauth', JSON.stringify({ state, redirectTo }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/auth',
    maxAge: 600,
  })
  return response
}
