import { createHash, randomBytes } from 'crypto'
import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { SITE_URL } from '@/lib/site'

// Sends the admin to Etsy to approve access. Etsy then sends them to ../callback.
export async function GET() {
  try {
    await requireAdmin()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const state = randomBytes(32).toString('base64url')
  const verifier = randomBytes(32).toString('base64url')

  const params = new URLSearchParams({
    response_type: 'code',
    redirect_uri: `${SITE_URL}/api/etsy/callback`,
    scope: 'listings_r listings_w shops_r transactions_r',
    client_id: process.env.ETSY_API_KEYSTRING!,
    state,
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
  })

  const response = NextResponse.redirect(`https://www.etsy.com/oauth/connect?${params}`)
  // Kept in this browser only, so nobody else can finish the sign-in
  response.cookies.set('etsy_oauth', `${state}.${verifier}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/etsy',
    maxAge: 600,
  })
  return response
}
