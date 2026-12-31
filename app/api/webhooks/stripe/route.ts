import Stripe from 'stripe'
import { SITE_URL } from '@/lib/site'
import { after } from 'next/server'
import { getStripe, getShippingDetails } from '@/lib/stripe'
import { countDiscountUse } from '@/lib/db/discounts'
import { createOrder, getCartVariants } from '@/lib/db/orders'
import { FROM_EMAIL, sendEmail } from '@/lib/resend'
import { revalidateStorefront } from '@/lib/revalidate'
import { sendStockToEtsy } from '@/lib/etsy-stock'
import { sendPinterestCheckout } from '@/lib/pinterest-capi'
import { orderConfirmationHtml, orderConfirmationSubject } from '@/emails/order-confirmation'
import { abandonedCartHtml, abandonedCartSubject } from '@/emails/abandoned-cart'
import { newOrderAdminHtml, newOrderAdminSubject } from '@/emails/new-order-admin'

export async function POST(req: Request) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')

  if (!sig) {
    return new Response('Missing stripe-signature header', { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = await getStripe().webhooks.constructEventAsync(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    )
  } catch (err) {
    console.error('Webhook signature verification failed:', err)
    return new Response('Webhook signature verification failed', { status: 400 })
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session
    if (session.mode === 'payment') {
      try {
        await handleCheckoutCompleted(session)
      } catch (err) {
        console.error('Failed to handle checkout.session.completed:', err)
        return new Response('Order creation failed', { status: 500 })
      }
    }
  }

  if (event.type === 'checkout.session.expired') {
    const session = event.data.object as Stripe.Checkout.Session
    try {
      await handleCheckoutExpired(session)
    } catch (err) {
      console.error('Failed to handle checkout.session.expired:', err)
    }
  }

  return new Response('OK', { status: 200 })
}

/** What was picked, like "11x14 / Framed" */
function optionLabel(variant?: { option1_value: string | null; option2_value: string | null }): string | null {
  return [variant?.option1_value, variant?.option2_value].filter(Boolean).join(' / ') || null
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  // Parse the cart we stored in metadata at checkout time
  const rawCart = session.metadata?.cart
  if (!rawCart) throw new Error('No cart metadata on session')

  const cart: { v: string; q: number }[] = JSON.parse(rawCart)
  const variantIds = cart.map((i) => i.v)

  const variants = await getCartVariants(variantIds)

  // Calculate subtotal from DB prices (Stripe total is the source of truth for what was charged)
  const subtotal = cart.reduce((sum, item) => {
    const v = variants.find((v) => v.id === item.v)
    return sum + (v?.price ?? 0) * item.q
  }, 0)

  const charged = session.amount_total ? session.amount_total / 100 : subtotal
  const shippingTotal = (session.total_details?.amount_shipping ?? 0) / 100
  const taxTotal = (session.total_details?.amount_tax ?? 0) / 100
  const discountTotal = (session.total_details?.amount_discount ?? 0) / 100
  const shipping = getShippingDetails(session)
  const addr = shipping?.address
  const shippingName = shipping?.name ?? session.customer_details?.name ?? null

  const orderItems = cart.map((item) => {
    const variant = variants.find((v) => v.id === item.v)
    const isDefaultTitle = variant?.option1_name === 'Title' || variant?.option1_name === null

    return {
      // Empty if it was deleted while the shopper was paying
      product_id: variant?.product.id ?? null,
      variant_id: variant?.id ?? null,
      title: variant?.product.title ?? 'Unknown Product',
      variant_title: isDefaultTitle ? null : optionLabel(variant),
      quantity: item.q,
      unit_price: variant?.price ?? 0,
      total_price: (variant?.price ?? 0) * item.q,
      image_url: variant?.product.imageUrl ?? null,
    }
  })

  const order = await createOrder({
    email: session.customer_details?.email?.toLowerCase() ?? '',
    status: 'paid',
    stripe_payment_intent_id: session.payment_intent as string | null,
    stripe_checkout_session_id: session.id,
    subtotal,
    shipping_total: shippingTotal,
    tax_total: taxTotal,
    total: charged,
    shipping_name: shippingName,
    shipping_address1: addr?.line1 ?? null,
    shipping_address2: addr?.line2 ?? null,
    shipping_city: addr?.city ?? null,
    shipping_state: addr?.state ?? null,
    shipping_zip: addr?.postal_code ?? null,
    shipping_country: addr?.country ?? 'US',
  }, orderItems)

  // Stripe can send the same checkout more than once
  if (!order) return
  after(() => sendStockToEtsy({ variantIds }))

  // Refresh the cached shop pages only when something just sold out, since they don't show counts
  const soldOut = (await getCartVariants(variantIds)).filter(v => v.inventory_policy === 'deny' && v.inventory_quantity <= 0)
  if (soldOut.length) revalidateStorefront()

  // Two people can pay for the last one at the same moment. The new order email points it out.
  const oversoldIds = new Set(soldOut.filter((v) => v.inventory_quantity < 0).map((v) => v.id))

  // Increment discount code usage count if one was applied
  const discountCodeId = session.metadata?.discount_code_id
  if (discountCodeId) {
    try {
      await countDiscountUse(discountCodeId)
    } catch (err) {
      console.error('Failed to increment discount usage:', err)
    }
  }

  const customerEmail = session.customer_details?.email

  // Report the purchase to Pinterest (non-critical, don't throw if it fails)
  if (customerEmail) {
    try {
      await sendPinterestCheckout({
        eventId: session.id,
        email: customerEmail,
        value: charged,
        currency: (session.currency ?? 'usd').toUpperCase(),
        items: orderItems.map((i) => ({
          id: i.variant_id ?? '',
          title: i.title,
          price: i.unit_price,
          quantity: i.quantity,
        })),
      })
    } catch (err) {
      console.error('Failed to send Pinterest checkout event:', err)
    }
  }

  // Send confirmation email (non-critical, don't throw if it fails)
  if (customerEmail) {
    try {
      await sendEmail({
        from: FROM_EMAIL,
        to: customerEmail,
        subject: orderConfirmationSubject(order.order_number),
        html: orderConfirmationHtml({
          orderNumber: order.order_number,
          customerName: session.customer_details?.name ?? null,
          customerEmail,
          items: orderItems.map((i) => ({
            title: i.title,
            variant_title: i.variant_title,
            quantity: i.quantity,
            unit_price: i.unit_price,
            total_price: i.total_price,
          })),
          subtotal,
          discountTotal,
          shippingTotal,
          taxTotal,
          total: charged,
          shippingName,
          shippingAddress1: addr?.line1 ?? null,
          shippingAddress2: addr?.line2 ?? null,
          shippingCity: addr?.city ?? null,
          shippingState: addr?.state ?? null,
          shippingZip: addr?.postal_code ?? null,
        }),
      })
    } catch (emailErr) {
      console.error('Failed to send confirmation email:', emailErr)
    }
  }

  // Let the shop owner know a new order came in (non-critical, don't throw if it fails)
  try {
    await sendEmail({
      from: FROM_EMAIL,
      to: process.env.ADMIN_EMAIL!,
      subject: newOrderAdminSubject(order.order_number, charged),
      html: newOrderAdminHtml({
        orderNumber: order.order_number,
        customerName: session.customer_details?.name ?? null,
        customerEmail: customerEmail ?? '',
        items: orderItems.map((i) => ({
          title: i.title,
          variant_title: i.variant_title,
          quantity: i.quantity,
          total_price: i.total_price,
          oversold: !!i.variant_id && oversoldIds.has(i.variant_id),
        })),
        shippingTotal,
        total: charged,
        shippingName: session.customer_details?.name ?? null,
        shippingAddress1: addr?.line1 ?? null,
        shippingAddress2: addr?.line2 ?? null,
        shippingCity: addr?.city ?? null,
        shippingState: addr?.state ?? null,
        shippingZip: addr?.postal_code ?? null,
        adminUrl: `${SITE_URL}/admin/orders/${order.id}`,
      }),
    })
  } catch (emailErr) {
    console.error('Failed to send new order notification:', emailErr)
  }
}

async function handleCheckoutExpired(session: Stripe.Checkout.Session) {
  // Only send recovery email if the customer consented to promotional emails
  const consented = session.consent?.promotions === 'opt_in'
  if (!consented) return

  // Need a recovery URL and an email address to send to
  const recoveryUrl = session.after_expiration?.recovery?.url
  const customerEmail = session.customer_details?.email
  if (!recoveryUrl || !customerEmail) return

  // Look up cart items from metadata
  const rawCart = session.metadata?.cart
  if (!rawCart) return

  const cart: { v: string; q: number }[] = JSON.parse(rawCart)
  if (cart.length === 0) return

  const variants = await getCartVariants(cart.map((i) => i.v))

  // The email's link goes straight to payment, so don't send it once there isn't enough left
  if (cart.some((i) => {
    const v = variants.find((v) => v.id === i.v)
    return !v || (v.inventory_policy !== 'continue' && v.inventory_quantity < i.q)
  })) return

  const items = cart.map((item) => {
    const variant = variants.find((v) => v.id === item.v)
    const isDefaultTitle = variant?.option1_name === 'Title' || variant?.option1_name === null

    return {
      title: variant?.product.title ?? 'Unknown Product',
      variant_title: isDefaultTitle ? null : optionLabel(variant),
      quantity: item.q,
      unit_price: variant?.price ?? 0,
      image_url: variant?.product.imageUrl ?? null,
    }
  })

  const customerName = session.customer_details?.name ?? null
  const discountCode = process.env.ABANDONED_CART_DISCOUNT_CODE ?? null

  await sendEmail({
    from: FROM_EMAIL,
    to: customerEmail,
    subject: abandonedCartSubject(customerName),
    html: abandonedCartHtml({ customerName, items, recoveryUrl, discountCode }),
  })
}
