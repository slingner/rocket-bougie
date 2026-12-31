import { isAdmin } from '@/lib/admin-auth'
import { updateOrder } from '@/lib/db/orders'
import { purchaseLabel } from '@/lib/shippo'

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await isAdmin()) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const body = await req.json()
  const rateId: string = body.rateId

  if (!rateId) return Response.json({ error: 'rateId required' }, { status: 400 })

  try {
    const transaction = await purchaseLabel(rateId)

    if (transaction.status !== 'SUCCESS') {
      const msg = transaction.messages?.map(m => m.text).join(', ') || 'Label purchase failed'
      return Response.json({ error: msg }, { status: 400 })
    }

    // Save tracking + label URL to order (don't auto-mark fulfilled — let admin do that)
    await updateOrder(id, {
      tracking_number: transaction.tracking_number,
      tracking_url: transaction.tracking_url_provider,
      label_url: transaction.label_url,
    })

    return Response.json({
      trackingNumber: transaction.tracking_number,
      trackingUrl: transaction.tracking_url_provider,
      labelUrl: transaction.label_url,
    })
  } catch (err) {
    console.error('Shippo purchase error:', err)
    return Response.json({ error: err instanceof Error ? err.message : 'Purchase failed' }, { status: 500 })
  }
}
