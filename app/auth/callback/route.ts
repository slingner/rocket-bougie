import { NextRequest, NextResponse } from 'next/server'
import { safeRedirectPath, startSession } from '@/lib/auth'
import { findOrCreateCustomer } from '@/lib/db/customers'

// Step 2 of Google sign-in: Google sends the visitor back here with a code.
// We swap the code for their profile, find or create the customer, attach any
// guest orders placed with the same email, and sign them in.
export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin
  const failed = () => NextResponse.redirect(new URL('/account/login?error=signin_failed', origin))

  const code = req.nextUrl.searchParams.get('code')
  const state = req.nextUrl.searchParams.get('state')

  let saved: { state?: string; redirectTo?: string } = {}
  try {
    saved = JSON.parse(req.cookies.get('rb_oauth')?.value ?? '{}')
  } catch {
    return failed()
  }
  if (!code || !state || !saved.state || state !== saved.state) return failed()

  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  if (!clientId || !clientSecret) return failed()

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/auth/callback`,
        grant_type: 'authorization_code',
      }),
    })
    if (!tokenRes.ok) return failed()
    const { access_token } = (await tokenRes.json()) as { access_token?: string }
    if (!access_token) return failed()

    const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${access_token}` },
    })
    if (!profileRes.ok) return failed()
    const profile = (await profileRes.json()) as {
      sub?: string; email?: string; email_verified?: boolean; given_name?: string; family_name?: string
    }
    // Only trust an address Google has verified
    if (!profile.sub || !profile.email || !profile.email_verified) return failed()

    const customer = await findOrCreateCustomer(profile.email, {
      googleSub: profile.sub,
      firstName: profile.given_name ?? null,
      lastName: profile.family_name ?? null,
    })
    await startSession(customer.id)
  } catch (err) {
    console.error('Google sign-in failed:', err)
    return failed()
  }

  const response = NextResponse.redirect(new URL(safeRedirectPath(saved.redirectTo), origin))
  response.cookies.delete({ name: 'rb_oauth', path: '/auth' })
  return response
}
