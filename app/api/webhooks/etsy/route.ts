import { createHmac, timingSafeEqual } from 'crypto'
import { after } from 'next/server'
import { recordEtsyOrder, sendStockToEtsy } from '@/lib/etsy-stock'

export const maxDuration = 60

/**
 * Check that a message really came from Etsy. Its age isn't checked because Etsy retries for hours,
 * and an old message is harmless: the order is always read fresh and only counted once.
 */
function isFromEtsy(headers: Headers, body: string): boolean {
  const secret = process.env.ETSY_WEBHOOK_SECRET
  if (!secret) throw new Error('ETSY_WEBHOOK_SECRET is not set')

  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64')
  const signed = `${headers.get('webhook-id')}.${headers.get('webhook-timestamp')}.${body}`
  const expected = createHmac('sha256', key).update(signed).digest()
  // There can be several signatures, and each may have a version in front, like "v1,abc="
  return (headers.get('webhook-signature') ?? '').split(/[\s,]+/).some(entry => {
    const signature = Buffer.from(entry, 'base64')
    return signature.length === expected.length && timingSafeEqual(signature, expected)
  })
}

// Etsy calls this when an order is paid or cancelled
export async function POST(req: Request) {
  const body = await req.text()
  if (!isFromEtsy(req.headers, body)) return new Response('Invalid signature', { status: 400 })

  const { event_type, resource_url } = JSON.parse(body) as { event_type: string; resource_url: string }
  const receiptId = resource_url?.match(/\/receipts\/(\d+)/)?.[1]
  if (!receiptId || !['order.paid', 'order.canceled'].includes(event_type)) return new Response('Ignored')

  // An error here makes Etsy try again later
  const productIds = await recordEtsyOrder(receiptId)
  if (productIds.length) after(() => sendStockToEtsy({ productIds }))
  return new Response('OK')
}
