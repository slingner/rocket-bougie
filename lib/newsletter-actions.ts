'use server'

// Newsletter actions used by the public storefront. Kept out of
// app/admin/newsletter/actions.ts so public pages don't bundle the admin actions.

import { headers } from 'next/headers'
import { hashToken, randomToken } from '@/lib/auth'
import { addDiscountCode } from '@/lib/db/discounts'
import {
  addConfirmation, findConfirmation, isSubscribed, saveSubscriber, setWelcomeCode, unsubscribe, wasSentConfirmation,
} from '@/lib/db/newsletter'
import { sendEmail, sendWithResend, unsubscribeLink } from '@/lib/email'
import { newsletterConfirmHtml, newsletterConfirmSubject } from '@/emails/newsletter-confirm'
import { buildWelcomeEmail } from '@/emails/newsletter-welcome'
import { getStripe } from '@/lib/stripe'
import { SITE_URL } from '@/lib/site'
import { verifyTurnstile } from '@/lib/turnstile'

function generateWelcomeCode(): string {
  // Avoids visually ambiguous characters (0/O, 1/I/L)
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  let suffix = ''
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)]
  }
  return `WELCOME${suffix}`
}

const LINK_DAYS = 7
// Someone who asks again sooner than this doesn't get a second email
const WAIT_MINUTES = 10

/**
 * Ask to join the newsletter. They only join after pressing the button in the email this sends, so
 * nobody can sign up an address that isn't theirs.
 */
export async function signUp(emailInput: string, turnstileToken: string): Promise<{ error?: string }> {
  const email = emailInput.toLowerCase().trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { error: 'Enter a valid email address.' }

  if (!(await verifyTurnstile(turnstileToken, (await headers()).get('cf-connecting-ip')))) {
    return { error: 'We could not check that you are a person. Please try again.' }
  }

  // Don't say so if they're already on the list, or the form could be used to look people up
  const since = new Date(Date.now() - WAIT_MINUTES * 60 * 1000).toISOString()
  if (await isSubscribed(email) || await wasSentConfirmation(email, since)) return {}

  const token = randomToken()
  try {
    await sendEmail({
      to: email,
      subject: newsletterConfirmSubject(),
      html: newsletterConfirmHtml(`${SITE_URL}/newsletter/confirm?token=${token}`),
    })
  } catch (err) {
    console.error('Failed to send a newsletter confirmation:', err)
    return { error: 'We could not send the email. Please try again.' }
  }
  await addConfirmation(await hashToken(token), email, new Date(Date.now() + LINK_DAYS * 24 * 60 * 60 * 1000).toISOString())
  return {}
}

export type ConfirmResult = 'code-sent' | 'already-had-code' | 'code-failed' | 'expired'

/** Join the newsletter from the emailed link, and email the welcome code. Opening the link again is harmless. */
export async function confirmSubscription(token: string): Promise<ConfirmResult> {
  const email = token ? await findConfirmation(await hashToken(token)) : null
  if (!email) return 'expired'

  const subscriber = await saveSubscriber(email, null, 'signup_form')
  if (subscriber.welcome_discount_code_id) return 'already-had-code'

  try {
    const code = await createWelcomeCode(subscriber.id)
    const { url, headers } = unsubscribeLink(subscriber.unsubscribe_token)
    await sendWithResend({
      to: email,
      subject: 'Welcome to Rocket Boogie Co. Here\'s 10% off!',
      html: buildWelcomeEmail({ code, unsubscribeUrl: url }),
      headers,
    })
    return 'code-sent'
  } catch (err) {
    console.error('Failed to send a welcome discount code:', err)
    return 'code-failed'
  }
}

/** Make a single-use code in Stripe and save who it's for. */
async function createWelcomeCode(subscriberId: string): Promise<string> {
  const code = generateWelcomeCode()
  const coupon = await getStripe().coupons.create({
    percent_off: 10,
    duration: 'once',
    name: 'Newsletter Welcome 10% off',
  })
  const promoCode = await getStripe().promotionCodes.create({
    promotion: { type: 'coupon', coupon: coupon.id },
    code,
    max_redemptions: 1,
  })

  try {
    await setWelcomeCode(subscriberId, await addDiscountCode({
      code,
      type: 'percentage',
      value: 10,
      usage_limit: 1,
      source: 'newsletter_welcome',
      stripe_coupon_id: coupon.id,
      stripe_promotion_code_id: promoCode.id,
    }))
  } catch (err) {
    await getStripe().promotionCodes.update(promoCode.id, { active: false }).catch(() => {})
    await getStripe().coupons.del(coupon.id).catch(() => {})
    throw err
  }
  return code
}

export async function unsubscribeByToken(token: string) {
  await unsubscribe(token)
}
