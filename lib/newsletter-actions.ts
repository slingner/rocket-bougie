'use server'

// Newsletter actions used by the public storefront. Kept out of
// app/admin/newsletter/actions.ts so public pages don't bundle the admin actions.

import { addDiscountCode } from '@/lib/db/discounts'
import { saveSubscriber, setWelcomeCode, unsubscribe } from '@/lib/db/newsletter'
import { FROM_EMAIL, sendEmail } from '@/lib/resend'
import { buildWelcomeEmail } from '@/emails/newsletter-welcome'
import { getStripe } from '@/lib/stripe'

function generateWelcomeCode(): string {
  // Avoids visually ambiguous characters (0/O, 1/I/L)
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  let suffix = ''
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)]
  }
  return `WELCOME${suffix}`
}

export async function publicSubscribe(email: string, name?: string) {
  const subscriber = await saveSubscriber(email, name || null, 'signup_form')

  // Don't generate a second code if they've already received one
  if (subscriber.welcome_discount_code_id) return

  try {
    const code = generateWelcomeCode()

    // Create Stripe coupon + unique single-use promotion code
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

    // Save the code, and remember who it's for
    try {
      await setWelcomeCode(subscriber.id, await addDiscountCode({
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

    // Send welcome email
    await sendEmail({
      from: FROM_EMAIL,
      to: subscriber.email,
      subject: 'Welcome to Rocket Boogie Co. — here\'s 10% off!',
      html: buildWelcomeEmail({ code }),
    })
  } catch (err) {
    // Subscriber is already added — log but don't surface the error to the user
    console.error('Failed to create welcome discount code:', err)
  }
}

export async function unsubscribeByToken(token: string) {
  await unsubscribe(token)
}
