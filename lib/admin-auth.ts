// Admin sign-in is handled by Cloudflare Access, which sits in front of /admin
// and only lets the store owner through. Access adds a signed token to every
// request it allows. This file checks that token itself, so the admin is still
// protected if a request ever reaches the Worker without going through Access
// (for example on the workers.dev address).
//
// Environment:
//   ADMIN_EMAIL            the one email allowed into admin
//   CF_ACCESS_TEAM_DOMAIN  e.g. "example.cloudflareaccess.com"
//   CF_ACCESS_AUD          the Access application's "Application Audience (AUD) Tag"
//   LOCAL_ADMIN_EMAIL      local development only (see localAdminEmail below)

import { cookies, headers } from 'next/headers'

type Jwk = JsonWebKey & { kid: string }

// Access's public signing keys, kept in memory for an hour
let cachedKeys: { keys: Jwk[]; fetchedAt: number } | null = null

async function accessKeys(teamDomain: string): Promise<Jwk[]> {
  if (cachedKeys && Date.now() - cachedKeys.fetchedAt < 60 * 60 * 1000) return cachedKeys.keys
  const res = await fetch(`https://${teamDomain}/cdn-cgi/access/certs`)
  if (!res.ok) throw new Error(`Could not load Cloudflare Access keys (${res.status})`)
  const { keys } = (await res.json()) as { keys: Jwk[] }
  cachedKeys = { keys, fetchedAt: Date.now() }
  return keys
}

function decodeBase64Url(part: string): Uint8Array<ArrayBuffer> {
  const base64 = part.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
  const bytes = new Uint8Array(new ArrayBuffer(binary.length))
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

/** The email in a Cloudflare Access token, or null if the token is missing, forged, expired or for another app. */
export async function emailFromAccessToken(token: string | null | undefined): Promise<string | null> {
  const teamDomain = process.env.CF_ACCESS_TEAM_DOMAIN
  const audience = process.env.CF_ACCESS_AUD
  if (!token || !teamDomain || !audience) return null

  try {
    const [headerPart, payloadPart, signaturePart] = token.split('.')
    if (!headerPart || !payloadPart || !signaturePart) return null

    const header = JSON.parse(new TextDecoder().decode(decodeBase64Url(headerPart))) as { kid?: string; alg?: string }
    if (header.alg !== 'RS256') return null

    const jwk = (await accessKeys(teamDomain)).find(k => k.kid === header.kid)
    if (!jwk) return null

    const key = await crypto.subtle.importKey(
      'jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']
    )
    const valid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5', key, decodeBase64Url(signaturePart),
      new TextEncoder().encode(`${headerPart}.${payloadPart}`)
    )
    if (!valid) return null

    const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(payloadPart))) as {
      aud?: string | string[]; exp?: number; iss?: string; email?: string
    }
    const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud]
    if (!audiences.includes(audience)) return null
    if (payload.iss !== `https://${teamDomain}`) return null
    if (!payload.exp || payload.exp * 1000 < Date.now()) return null

    return payload.email?.toLowerCase() ?? null
  } catch {
    return null
  }
}

// Running the site on your own computer has no Cloudflare Access in front of
// it. Setting LOCAL_ADMIN_EMAIL in .dev.vars signs you in as that address, but
// only for requests to localhost. Never set it on the deployed Worker.
function localAdminEmail(host: string | null): string | null {
  const email = process.env.LOCAL_ADMIN_EMAIL
  if (!email || !host) return null
  const hostname = host.split(':')[0]
  return hostname === 'localhost' || hostname === '127.0.0.1' ? email.toLowerCase() : null
}

/** The signed-in admin's email for a request, or null. `token` is the Access header or cookie value. */
export async function adminEmailFor(host: string | null, token: string | null | undefined): Promise<string | null> {
  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase()
  if (!adminEmail) return null
  const email = localAdminEmail(host) ?? await emailFromAccessToken(token)
  return email === adminEmail ? email : null
}

/** The signed-in admin's email, or null. For server components, route handlers and server actions. */
export async function getAdminEmail(): Promise<string | null> {
  const [headerList, cookieStore] = await Promise.all([headers(), cookies()])
  // Access sends the token as a header on protected paths and as a cookie everywhere else
  const token = headerList.get('cf-access-jwt-assertion') ?? cookieStore.get('CF_Authorization')?.value
  return adminEmailFor(headerList.get('host'), token)
}

// True when the request comes from the store admin.
export async function isAdmin(): Promise<boolean> {
  return (await getAdminEmail()) !== null
}

// For server actions: stop immediately if the caller isn't the admin.
// Server actions are public POST endpoints, so the /admin page guard in
// proxy.ts doesn't protect them on its own.
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) throw new Error('Unauthorized')
}
