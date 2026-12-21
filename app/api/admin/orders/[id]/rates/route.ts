import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/server'
import { getRates } from '@/lib/shippo'
import { getPBRates } from '@/lib/pitney-bowes'
import { parseParcel } from '@/lib/parcel'

async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || user.email !== process.env.ADMIN_EMAIL) return null
  return createAdminClient()
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const adminClient = await requireAdmin()
  if (!adminClient) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const carrier: 'pb' | 'shippo' | 'both' = body.carrier ?? 'both'
  const parcel = parseParcel(body.parcel)
  if (!parcel) return Response.json({ error: 'Enter a weight and all three dimensions' }, { status: 400 })

  const supabase = await adminClient

  const { data: order } = await supabase
    .from('orders')
    .select('shipping_name, shipping_address1, shipping_address2, shipping_city, shipping_state, shipping_zip, shipping_country')
    .eq('id', id)
    .single()

  if (!order) return Response.json({ error: 'Order not found' }, { status: 404 })
  if (!order.shipping_address1) return Response.json({ error: 'Order has no shipping address' }, { status: 400 })

  const runShippo = carrier === 'shippo' || carrier === 'both'
  const runPB = carrier === 'pb' || carrier === 'both'

  const [shippoResult, pbResult] = await Promise.allSettled([
    runShippo ? getRates({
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
    }) : Promise.resolve([]),
    runPB ? getPBRates({
      fromZip: process.env.SHIPPO_FROM_ZIP ?? '',
      toStreet1: order.shipping_address1,
      toZip: order.shipping_zip ?? '',
      toCountry: order.shipping_country ?? 'US',
      weightLb: parcel.weightLb,
      lengthIn: parcel.lengthIn,
      widthIn: parcel.widthIn,
      heightIn: parcel.heightIn,
      parcelType: parcel.parcelType,
    }) : Promise.resolve([]),
  ])

  if (shippoResult.status === 'rejected') console.error('Shippo rates error:', shippoResult.reason)
  if (pbResult.status === 'rejected') console.error('Pitney Bowes rates error:', pbResult.reason)

  if (shippoResult.status === 'rejected' && pbResult.status === 'rejected') {
    return Response.json({ error: 'Failed to get rates from both carriers' }, { status: 500 })
  }

  const shippoRates = shippoResult.status === 'fulfilled'
    ? [...shippoResult.value].sort((a, b) => Number(a.amount) - Number(b.amount))
    : []
  const pbRates = pbResult.status === 'fulfilled' ? pbResult.value : []

  const shippoError = (runShippo && shippoResult.status === 'rejected')
    ? (shippoResult.reason instanceof Error ? shippoResult.reason.message : 'Shippo unavailable')
    : null
  const pbError = (runPB && pbResult.status === 'rejected')
    ? (pbResult.reason instanceof Error ? pbResult.reason.message : 'Pitney Bowes unavailable')
    : null

  return Response.json({ shippoRates, pbRates, shippoError, pbError })
}
