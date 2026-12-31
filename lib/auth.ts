// Customer sign-in. Customers sign in with Google or with a one-time link
// sent to their email; either way the result is a session cookie.
//
// The store admin does not sign in here — admin uses Cloudflare Access
// (see lib/admin-auth.ts).

import { cookies } from 'next/headers'
import {
  deleteSession, getCustomerBySession, insertSession, type Customer,
} from '@/lib/db/customers'

const SESSION_COOKIE = 'rb_session'
const SESSION_DAYS = 30

// Tells the page header to say "Account" instead of "Sign in" without asking the server. It isn't
// proof of anything, so never use it to decide what someone may see.
const SIGNED_IN_COOKIE = 'rb_signed_in' // also in components/Nav.tsx

export function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
}

/** Tokens are stored hashed, so the database never holds anything usable for signing in. */
export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
}

/** The signed-in customer, or null. */
export async function getCurrentCustomer(): Promise<Customer | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null
  return getCustomerBySession(await hashToken(token))
}

/** Sign a customer in on this browser. Call from a route handler or server action. */
export async function startSession(customerId: string): Promise<void> {
  const token = randomToken()
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)
  await insertSession(await hashToken(token), customerId, expires.toISOString())
  const options = { secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', expires } as const
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, { ...options, httpOnly: true })
  cookieStore.set(SIGNED_IN_COOKIE, '1', options)
}

export async function endSession(): Promise<void> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  if (token) await deleteSession(await hashToken(token))
  cookieStore.delete(SESSION_COOKIE)
  cookieStore.delete(SIGNED_IN_COOKIE)
}

/** Only allow redirects to pages on this site. */
export function safeRedirectPath(path: string | null | undefined, fallback = '/account'): string {
  if (!path || !path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) return fallback
  return path
}
