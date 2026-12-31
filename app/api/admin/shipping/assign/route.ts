import { isAdmin } from '@/lib/admin-auth'
import { assignShippingProfile } from '@/lib/db/shipping'
// Assign a shipping profile to one or more variant IDs
// Body: { variantIds: string[], profileId: string | null }
export async function POST(req: Request) {
  if (!await isAdmin()) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const variantIds: string[] = body.variantIds
  const profileId: string | null = body.profileId ?? null

  if (!variantIds || variantIds.length === 0) {
    return Response.json({ error: 'No variant IDs provided' }, { status: 400 })
  }

  await assignShippingProfile(variantIds, profileId)
  return Response.json({ ok: true, updated: variantIds.length })
}
