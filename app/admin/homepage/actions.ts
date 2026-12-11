'use server'

import { requireAdmin } from '@/lib/admin-auth'
import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/server'
import type { SeasonalBanner } from '@/lib/seasonal'

type BannerInput = Omit<SeasonalBanner, 'id' | 'created_at' | 'updated_at'> & { id?: string }

export async function saveBanner(data: BannerInput): Promise<SeasonalBanner> {
  await requireAdmin()
  const supabase = createAdminClient()
  const { id, ...fields } = data
  const record = { ...fields, updated_at: new Date().toISOString() }

  let saved
  if (id) {
    const { data: r, error } = await supabase.from('seasonal_banners').update(record).eq('id', id).select().single()
    if (error) throw new Error(error.message)
    saved = r
  } else {
    const { data: r, error } = await supabase.from('seasonal_banners').insert(record).select().single()
    if (error) throw new Error(error.message)
    saved = r
  }

  revalidatePath('/')
  return saved as SeasonalBanner
}

export async function uploadBannerImage(formData: FormData): Promise<string> {
  await requireAdmin()
  const supabase = createAdminClient()
  const file = formData.get('file') as File
  if (!file) throw new Error('No file provided')

  const ext = file.name.split('.').pop() ?? 'jpg'
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
  const path = `site/banners/${filename}`

  const arrayBuffer = await file.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)

  const { error } = await supabase.storage
    .from('product-images')
    .upload(path, buffer, { contentType: file.type, upsert: false })

  if (error) throw new Error(error.message)

  const { data: { publicUrl } } = supabase.storage
    .from('product-images')
    .getPublicUrl(path)

  return publicUrl
}

export async function setSeasonalBannersEnabled(enabled: boolean): Promise<void> {
  await requireAdmin()
  const supabase = createAdminClient()
  await supabase.from('homepage_settings').update({ seasonal_banners_enabled: enabled }).eq('id', 1)
  revalidatePath('/')
}

export async function deleteBanner(id: string): Promise<void> {
  await requireAdmin()
  const supabase = createAdminClient()
  await supabase.from('seasonal_banners').delete().eq('id', id)
  revalidatePath('/')
}
