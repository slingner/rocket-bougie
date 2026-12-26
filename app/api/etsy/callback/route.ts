import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { requestTokens } from '@/lib/etsy'

// Etsy sends the admin back here after they approve (or refuse) access
export async function GET(req: NextRequest) {
  try {
    await requireAdmin()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const finish = (result: string) => {
    const response = NextResponse.redirect(`${process.env.NEXT_PUBLIC_SITE_URL}/admin/etsy?${result}`)
    response.cookies.set('etsy_oauth', '', { path: '/api/etsy', maxAge: 0 })
    return response
  }

  const { searchParams } = req.nextUrl
  const code = searchParams.get('code')
  if (!code) return finish('error=access_was_not_granted')

  const [state, verifier] = req.cookies.get('etsy_oauth')?.value.split('.') ?? []
  if (!state || !verifier || state !== searchParams.get('state')) return finish('error=sign-in_expired')

  try {
    await requestTokens({
      grant_type: 'authorization_code',
      redirect_uri: `${process.env.NEXT_PUBLIC_SITE_URL}/api/etsy/callback`,
      code,
      code_verifier: verifier,
    })
  } catch (err) {
    console.error('[etsy]', err)
    return finish('error=sign-in_failed')
  }
  return finish('connected=1')
}
