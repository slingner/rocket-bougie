import { SITE_URL } from '@/lib/site'
import { findDiscountCode, listDiscountRules } from '@/lib/db/discounts'
import { getCartVariants } from '@/lib/db/orders'
import { getStripe } from '@/lib/stripe'
import { calculateRuleDiscounts, dealTags } from '@/lib/discounts'
import { calculateShipping, FREE_SHIPPING_THRESHOLD } from '@/lib/shipping'

interface CartItem {
  variantId: string
  quantity: number
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const items: CartItem[] = body.items
    const discountCode: string | null = body.discountCode ?? null
    const allowPromoCodes: boolean = body.allowPromoCodes ?? false

    if (!Array.isArray(items) || items.length === 0) {
      return Response.json({ error: 'Cart is empty' }, { status: 400 })
    }

    // Quantities come from the browser, so make sure each is a whole number of at least 1
    const itemsAreValid = items.every(
      (i) => typeof i?.variantId === 'string' && Number.isInteger(i.quantity) && i.quantity > 0
    )
    if (!itemsAreValid) {
      return Response.json({ error: 'Invalid cart' }, { status: 400 })
    }

    // Look up variant prices from the DB; never trust prices sent from the client
    const variants = (await getCartVariants(items.map(i => i.variantId))).filter(v => !v.product.hidden)

    if (items.some((i) => !variants.some((v) => v.id === i.variantId))) {
      return Response.json(
        { error: 'Something in your cart is no longer available. Please remove it to check out.' },
        { status: 409 }
      )
    }

    // Never sell more than there is
    const shortages = variants.flatMap((variant) => {
      const wanted = items.filter((i) => i.variantId === variant.id).reduce((sum, i) => sum + i.quantity, 0)
      const left = Math.max(variant.inventory_quantity, 0)
      if (variant.inventory_policy === 'continue' || wanted <= left) return []

      const option = variant.option1_name === 'Title'
        ? ''
        : ` (${[variant.option1_value, variant.option2_value].filter(Boolean).join(' / ')})`
      return [left === 0
        ? `${variant.product.title}${option} is sold out. Please remove it to check out.`
        : `Only ${left} left of ${variant.product.title}${option}. Please lower the quantity to check out.`]
    })
    if (shortages.length > 0) {
      return Response.json({ error: shortages.join(' ') }, { status: 409 })
    }

    // Build Stripe line items
    const lineItems = items.map((item) => {
      const variant = variants.find((v) => v.id === item.variantId)
      if (!variant) {
        throw new Error(`Variant not found: ${item.variantId}`)
      }

      const { product } = variant

      const isDefaultTitle =
        variant.option1_name === 'Title' || variant.option1_name === null

      const variantSuffix = [variant.option1_value, variant.option2_value]
        .filter(Boolean)
        .join(' / ')

      return {
        price_data: {
          currency: 'usd',
          unit_amount: Math.round(variant.price * 100),
          tax_behavior: 'exclusive' as const,
          product_data: {
            name: isDefaultTitle ? product.title : `${product.title}: ${variantSuffix}`,
            tax_code: 'txcd_99999999', // General - Tangible Goods
          },
        },
        quantity: item.quantity,
      }
    })

    // Calculate shipping from profile assignments
    const subtotalForShipping = items.reduce((sum, item) => {
      const v = variants.find((v) => v.id === item.variantId)
      return sum + (v?.price ?? 0) * item.quantity
    }, 0)

    let shippingAmountCents: number

    if (subtotalForShipping >= FREE_SHIPPING_THRESHOLD) {
      shippingAmountCents = 0
    } else {
      const shippingItems = items.map((item) => {
        const variant = variants.find((v) => v.id === item.variantId)
        const profile = variant?.profile ?? null
        return { quantity: item.quantity, profile }
      })
      shippingAmountCents = Math.round(calculateShipping(shippingItems) * 100)
    }

    // Fetch active discount rules and apply automatic volume discounts
    const rules = await listDiscountRules({ activeOnly: true })

    const cartItemsForDiscount = items.map((item) => {
      const variant = variants.find((v) => v.id === item.variantId)
      return {
        tags: dealTags(variant?.product.tags ?? [], variant?.option1_value ? `${variant.option1_value} / ${variant.option2_value ?? ''}` : null),
        price: variant?.price ?? 0,
        quantity: item.quantity,
      }
    })

    const ruleDiscounts = calculateRuleDiscounts(cartItemsForDiscount, rules)

    // Create a temporary Stripe coupon for any volume deal discounts.
    // Negative line items are not supported in live mode.
    let volumeCouponId: string | null = null
    const totalVolumeCents = ruleDiscounts.reduce((sum, rd) => {
      return sum + Math.round(rd.discountAmount * 100)
    }, 0)

    if (totalVolumeCents > 0) {
      const names = ruleDiscounts.map(rd => rd.name).join(' + ')
      const coupon = await getStripe().coupons.create({
        amount_off: totalVolumeCents,
        currency: 'usd',
        duration: 'once',
        name: names.length <= 40 ? names : 'Bundle deals', // Stripe allows 40 characters
      })
      volumeCouponId = coupon.id
    }

    // Validate discount code server-side (re-validate to prevent tampering)
    let stripePromotionCodeId: string | null = null
    let stripeCouponId: string | null = null  // fallback for codes created before promo code migration
    let discountCodeId: string | null = null

    if (discountCode) {
      const code = await findDiscountCode(discountCode)

      if (code && code.active) {
        const notExpired = !code.expires_at || new Date(code.expires_at) >= new Date()
        const notExhausted = code.usage_limit === null || code.usage_count < code.usage_limit
        const minMet = code.min_order_amount === null || subtotalForShipping >= code.min_order_amount

        if (notExpired && notExhausted && minMet) {
          discountCodeId = code.id
          if (code.stripe_promotion_code_id) {
            stripePromotionCodeId = code.stripe_promotion_code_id
          } else if (code.stripe_coupon_id) {
            // Legacy codes created before promotion code support
            stripeCouponId = code.stripe_coupon_id
          }
        }
      }
    }

    // Store the cart + discount info in session metadata so the webhook can create the order.
    // Use short keys ("v" and "q") to stay well under Stripe's 500-char limit per value.
    const cartMeta = JSON.stringify(
      items.map((i) => ({ v: i.variantId, q: i.quantity }))
    )

    const origin = req.headers.get('origin') ?? SITE_URL

    const session = await getStripe().checkout.sessions.create({
      mode: 'payment',
      line_items: lineItems,
      success_url: `${origin}/order/confirmation?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/cart`,
      shipping_address_collection: {
        allowed_countries: ['US'],
      },
      shipping_options: [
        {
          shipping_rate_data: {
            type: 'fixed_amount',
            fixed_amount: { amount: shippingAmountCents, currency: 'usd' },
            display_name: shippingAmountCents === 0 ? 'Free Shipping' : 'USPS First-Class Mail',
            delivery_estimate: {
              minimum: { unit: 'business_day', value: 5 },
              maximum: { unit: 'business_day', value: 7 },
            },
            tax_behavior: 'exclusive',
          },
        },
      ],
      automatic_tax: { enabled: true },
      consent_collection: { promotions: 'auto' },
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      metadata: {
        cart: cartMeta,
        ...(discountCodeId ? { discount_code_id: discountCodeId } : {}),
      },
      // allow_promotion_codes and discounts are mutually exclusive in Stripe.
      // after_expiration.recovery.allow_promotion_codes is also incompatible with discounts[].
      ...(() => {
        const discounts: Array<{ coupon: string } | { promotion_code: string }> = []
        if (volumeCouponId) discounts.push({ coupon: volumeCouponId })
        if (stripePromotionCodeId) discounts.push({ promotion_code: stripePromotionCodeId })
        else if (stripeCouponId) discounts.push({ coupon: stripeCouponId })

        const usingDiscounts = discounts.length > 0

        return {
          after_expiration: {
            recovery: { enabled: true, allow_promotion_codes: !usingDiscounts },
          },
          ...(usingDiscounts ? { discounts } : allowPromoCodes ? { allow_promotion_codes: true } : {}),
        }
      })(),
    })

    return Response.json({ url: session.url })
  } catch (err) {
    console.error('Checkout error:', err)
    // The cart shows this to the shopper, so keep the details in the log
    return Response.json({ error: 'Checkout is not working right now. Please try again in a minute.' }, { status: 500 })
  }
}
