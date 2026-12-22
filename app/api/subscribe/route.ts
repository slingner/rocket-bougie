import { stripe } from '@/lib/stripe'
import { STICKER_CLUB_ENABLED } from '@/lib/features'

const STICKER_CLUB_PRICE_CENTS = 900 // $9.00
const STICKER_CLUB_LOOKUP_KEY = 'sticker-club-monthly-v2'

async function getStickerClubPrice() {
  // Retrieve by lookup key first (idempotent)
  const existing = await stripe.prices.list({
    lookup_keys: [STICKER_CLUB_LOOKUP_KEY],
    limit: 1,
    expand: ['data.product'],
  })

  if (existing.data.length > 0) return existing.data[0]

  // First time setup: create the product and price
  const product = await stripe.products.create({
    name: 'Monthly Sticker Club',
    description: '3 curated Rocket Boogie stickers shipped every month.',
  })

  return stripe.prices.create({
    product: product.id,
    unit_amount: STICKER_CLUB_PRICE_CENTS,
    currency: 'usd',
    recurring: { interval: 'month' },
    lookup_key: STICKER_CLUB_LOOKUP_KEY,
    transfer_lookup_key: true,
  })
}

export async function POST(req: Request) {
  if (!STICKER_CLUB_ENABLED) return Response.json({ error: 'Sticker Club is not available right now.' }, { status: 404 })

  try {
    const price = await getStickerClubPrice()
    const origin = req.headers.get('origin') ?? process.env.NEXT_PUBLIC_SITE_URL!

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: price.id, quantity: 1 }],
      success_url: `${origin}/sticker-club/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/sticker-club`,
      billing_address_collection: 'required',
      shipping_address_collection: { allowed_countries: ['US'] },
      automatic_tax: { enabled: true },
    })

    return Response.json({ url: session.url })
  } catch (err) {
    console.error('Subscription checkout error:', err)
    return Response.json(
      { error: err instanceof Error ? err.message : 'Failed to start checkout' },
      { status: 500 }
    )
  }
}
