import { isAdmin } from '@/lib/admin-auth'
import { getOrder, updateOrder } from '@/lib/db/orders'
import { purchasePBLabel } from '@/lib/pitney-bowes'
import { parseParcel, trackingUrlFor } from '@/lib/parcel'

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await isAdmin()) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const { carrier, serviceId, parcelType, carrierAccount } = body as {
    carrier: string
    serviceId: string
    parcelType: string
    carrierAccount: string
  }

  if (!carrier || !serviceId || !parcelType) {
    return Response.json({ error: 'carrier, serviceId, and parcelType are required' }, { status: 400 })
  }

  const parcel = parseParcel(body.parcel)
  if (!parcel) return Response.json({ error: 'Enter a weight and all three dimensions' }, { status: 400 })

  const order = await getOrder(id)
  if (!order) return Response.json({ error: 'Order not found' }, { status: 404 })
  if (!order.shipping_address1) return Response.json({ error: 'Order has no shipping address' }, { status: 400 })

  try {
    const transaction = await purchasePBLabel({
      fromName: process.env.SHIPPO_FROM_NAME ?? 'Rocket Boogie Co.',
      fromStreet1: process.env.SHIPPO_FROM_STREET1!,
      fromCity: process.env.SHIPPO_FROM_CITY!,
      fromState: process.env.SHIPPO_FROM_STATE!,
      fromZip: process.env.SHIPPO_FROM_ZIP!,
      fromPhone: process.env.SHIPPO_FROM_PHONE ?? '',
      toName: order.shipping_name ?? 'Customer',
      toStreet1: order.shipping_address1,
      toStreet2: order.shipping_address2,
      toCity: order.shipping_city ?? '',
      toState: order.shipping_state ?? '',
      toZip: order.shipping_zip ?? '',
      toCountry: order.shipping_country ?? 'US',
      weightLb: parcel.weightLb,
      lengthIn: parcel.lengthIn,
      widthIn: parcel.widthIn,
      heightIn: parcel.heightIn,
      carrier,
      serviceId,
      // The rate's own parcel type, so the label matches what was quoted
      parcelType,
      carrierAccount: carrierAccount ?? '',
    })

    await updateOrder(id, {
      tracking_number: transaction.trackingNumber,
      tracking_url: trackingUrlFor(carrier, transaction.trackingNumber),
      label_url: transaction.labelUrl,
    })

    return Response.json({
      trackingNumber: transaction.trackingNumber,
      labelUrl: transaction.labelUrl,
    })
  } catch (err) {
    console.error('Pitney Bowes purchase error:', err)
    return Response.json({ error: err instanceof Error ? err.message : 'Purchase failed' }, { status: 500 })
  }
}
