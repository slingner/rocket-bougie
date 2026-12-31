import { isAdmin } from '@/lib/admin-auth'
import { removeShippingProfile, updateShippingProfile } from '@/lib/db/shipping'
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await isAdmin()) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const body = await req.json()

  return Response.json(await updateShippingProfile(id, {
    name: body.name,
    description: body.description ?? null,
    base_price: Number(body.base_price),
    additional_price: Number(body.additional_price),
    pounds: body.pounds != null ? Number(body.pounds) : null,
    length_in: body.length_in != null ? Number(body.length_in) : null,
    width_in: body.width_in != null ? Number(body.width_in) : null,
    height_in: body.height_in != null ? Number(body.height_in) : null,
    parcel_type: body.parcel_type ?? 'LGENV',
  }))
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await isAdmin()) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  await removeShippingProfile(id)
  return Response.json({ ok: true })
}
