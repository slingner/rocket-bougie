'use server'

// Customer sign-in actions: emailed one-time links, and signing out.
// Google sign-in lives in app/auth/google and app/auth/callback.

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { signInLinkHtml, signInLinkSubject } from '@/emails/sign-in-link'
import { endSession, hashToken, randomToken, safeRedirectPath, startSession } from './auth'
import { consumeLoginToken, countRecentLoginTokens, findOrCreateCustomer, insertLoginToken } from './db/customers'
import { sendEmail } from './email'
import { SITE_URL } from './site'
import { verifyTurnstile } from './turnstile'

const LINK_MINUTES = 15
const MAX_LINKS_PER_WINDOW = 3

/**
 * Email a one-time sign-in link. Always reports success for a well-formed
 * address, so the form can't be used to find out who has an account.
 */
export async function requestLoginLink(emailInput: string, turnstileToken: string, redirectTo?: string): Promise<{ error?: string }> {
  const email = emailInput.toLowerCase().trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { error: 'Enter a valid email address.' }

  // Stops one visitor sending links to lots of addresses
  const ip = (await headers()).get('cf-connecting-ip') ?? 'local'
  const { success } = await getCloudflareContext().env.SIGN_IN_LIMIT.limit({ key: ip })
  if (!success) return { error: 'Too many tries. Please wait a minute and try again.' }

  if (!(await verifyTurnstile(turnstileToken, ip))) return { error: 'We could not check that you are a person. Please try again.' }

  // And at most a few links to the same address
  const windowStart = new Date(Date.now() - LINK_MINUTES * 60 * 1000).toISOString()
  if (await countRecentLoginTokens(email, windowStart) >= MAX_LINKS_PER_WINDOW) return {}

  const token = randomToken()
  await insertLoginToken(await hashToken(token), email, new Date(Date.now() + LINK_MINUTES * 60 * 1000).toISOString())
  const url = `${SITE_URL}/auth/email?${new URLSearchParams({ token, redirect: safeRedirectPath(redirectTo) })}`

  try {
    await sendEmail({ to: email, subject: signInLinkSubject(), html: signInLinkHtml(url) })
    return {}
  } catch (err) {
    console.error('Failed to send a sign-in link:', err)
    return { error: 'We could not send the email. Please try again.' }
  }
}

/** Finish signing in from an emailed link. Redirects on success; returns an error if the link is no good. */
export async function completeEmailLogin(token: string, redirectTo?: string): Promise<{ error: string }> {
  const email = token ? await consumeLoginToken(await hashToken(token)) : null
  if (!email) return { error: 'This sign-in link has expired or was already used. Request a new one.' }

  const customer = await findOrCreateCustomer(email)
  await startSession(customer.id)
  redirect(safeRedirectPath(redirectTo))
}

export async function signOut(): Promise<void> {
  await endSession()
  redirect('/')
}
