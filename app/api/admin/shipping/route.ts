import { isAdmin } from '@/lib/admin-auth'
import { addShippingProfile, listShippingProfiles } from '@/lib/db/shipping'

export async function GET() {
  if (!await isAdmin()) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  return Response.json(await listShippingProfiles())
}

export async function POST(req: Request) {
  if (!await isAdmin()) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()

  return Response.json(await addShippingProfile({
    name: body.name,
    description: body.description ?? null,
    base_price: Number(body.base_price),
    additional_price: Number(body.additional_price),
    sort_order: body.sort_order ?? 0,
    parcel_type: body.parcel_type ?? 'LGENV',
  }))
}
