// Server-side check of a Cloudflare Turnstile token (the "are you human"
// check on the newsletter, contact and sign-in forms). Fails closed: without the secret key, or if
// Cloudflare can't be reached, the token is treated as invalid.
//
// Environment:
//   NEXT_PUBLIC_TURNSTILE_SITE_KEY  shown in the browser (set when building)
//   TURNSTILE_SECRET_KEY            used here (a Worker secret)

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export async function verifyTurnstile(token: string | null | undefined, ip: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret || !token || token.length > 2048) return false

  try {
    const body = new URLSearchParams({ secret, response: token })
    if (ip) body.set('remoteip', ip)
    const res = await fetch(VERIFY_URL, { method: 'POST', body })
    if (!res.ok) return false
    const result = (await res.json()) as { success?: boolean }
    return result.success === true
  } catch (err) {
    console.error('Turnstile check failed:', err)
    return false
  }
}
