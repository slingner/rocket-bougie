import Stripe from 'stripe'

let stripe: Stripe | null = null

/** Made when it's first needed, since the key isn't there while the site is being built. */
export function getStripe(): Stripe {
  return (stripe ??= new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2026-02-25.clover',
    httpClient: Stripe.createFetchHttpClient(), // the default one uses Node's http, which can hang on Cloudflare
  }))
}

type ShippingDetails = { name?: string | null; address?: Stripe.Address | null }

// Stripe moved the shipping address from `session.shipping_details` to
// `session.collected_information.shipping_details` in newer API versions.
// Webhook payloads use the API version set on the webhook endpoint, which can
// differ from the version above, so check both places.
export function getShippingDetails(session: Stripe.Checkout.Session): ShippingDetails | null {
  const legacy = (session as unknown as { shipping_details?: ShippingDetails | null }).shipping_details
  return session.collected_information?.shipping_details ?? legacy ?? null
}
