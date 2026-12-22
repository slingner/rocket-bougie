'use server'

import { requireAdmin } from '@/lib/admin-auth'
import { createAdminClient } from '@/lib/supabase/server'
import { resend, FROM_EMAIL } from '@/lib/resend'
import { revalidatePath } from 'next/cache'
import { buildTemplateHtml, type TemplateId } from './email-templates'

// ─── Subscribers ────────────────────────────────────────────────────────────

export async function getSubscribers() {
  await requireAdmin()
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('newsletter_subscribers')
    .select('*')
    .order('subscribed_at', { ascending: false })
  if (error) throw error
  return data
}

export async function addSubscriber(email: string, name?: string) {
  await requireAdmin()
  const supabase = createAdminClient()
  const { error } = await supabase
    .from('newsletter_subscribers')
    .upsert(
      { email: email.toLowerCase().trim(), name: name || null, source: 'admin', status: 'subscribed' },
      { onConflict: 'email' }
    )
  if (error) throw error
  revalidatePath('/admin/newsletter')
}

export async function deleteSubscriber(id: string) {
  await requireAdmin()
  const supabase = createAdminClient()
  const { error } = await supabase
    .from('newsletter_subscribers')
    .delete()
    .eq('id', id)
  if (error) throw error
  revalidatePath('/admin/newsletter')
}

// ─── Campaigns ───────────────────────────────────────────────────────────────

export async function getCampaigns() {
  await requireAdmin()
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('newsletter_campaigns')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function getCampaign(id: string) {
  await requireAdmin()
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('newsletter_campaigns')
    .select('*')
    .eq('id', id)
    .single()
  if (error) throw error
  return data
}

export async function createCampaign(
  subject: string,
  contentHtml: string,
  previewText?: string,
  templateId: TemplateId = 'classic',
  imageUrl?: string
) {
  await requireAdmin()
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('newsletter_campaigns')
    .insert({
      subject,
      content_html: contentHtml,
      preview_text: previewText || null,
      template_id: templateId,
      image_url: imageUrl || null,
    })
    .select('id')
    .single()
  if (error) throw error
  revalidatePath('/admin/newsletter')
  return data.id as string
}

export async function updateCampaign(
  id: string,
  subject: string,
  contentHtml: string,
  previewText?: string,
  templateId?: TemplateId,
  imageUrl?: string
) {
  await requireAdmin()
  const supabase = createAdminClient()
  const { error } = await supabase
    .from('newsletter_campaigns')
    .update({
      subject,
      content_html: contentHtml,
      preview_text: previewText || null,
      ...(templateId ? { template_id: templateId } : {}),
      image_url: imageUrl !== undefined ? (imageUrl || null) : undefined,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('status', 'draft')
  if (error) throw error
  revalidatePath('/admin/newsletter')
}

export async function deleteCampaign(id: string) {
  await requireAdmin()
  const supabase = createAdminClient()
  const { error } = await supabase
    .from('newsletter_campaigns')
    .delete()
    .eq('id', id)
    .eq('status', 'draft')
  if (error) throw error
  revalidatePath('/admin/newsletter')
}

export async function sendCampaign(id: string): Promise<number> {
  await requireAdmin()
  const supabase = createAdminClient()

  const { data: campaign, error: campaignError } = await supabase
    .from('newsletter_campaigns')
    .select('*')
    .eq('id', id)
    .eq('status', 'draft')
    .single()

  if (campaignError || !campaign) throw new Error('Campaign not found or already sent')

  const { data: subscribers, error: subError } = await supabase
    .from('newsletter_subscribers')
    .select('email, name, unsubscribe_token')
    .eq('status', 'subscribed')

  if (subError) throw subError
  if (!subscribers || subscribers.length === 0) throw new Error('No active subscribers')

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://rocketboogie.com'
  const physicalAddress = process.env.BUSINESS_ADDRESS ?? 'San Francisco, CA'

  const BATCH_SIZE = 100
  let sentCount = 0

  for (let i = 0; i < subscribers.length; i += BATCH_SIZE) {
    const batch = subscribers.slice(i, i + BATCH_SIZE)
    const emails = batch.map(sub => {
      const unsubscribeUrl = `${siteUrl}/unsubscribe?token=${sub.unsubscribe_token}`
      return {
        from: FROM_EMAIL,
        to: sub.email,
        subject: campaign.subject,
        html: buildTemplateHtml(campaign.template_id as TemplateId, {
          subject: campaign.subject,
          previewText: campaign.preview_text,
          bodyContent: campaign.content_html,
          imageUrl: campaign.image_url,
          siteUrl,
          unsubscribeUrl,
          physicalAddress,
        }),
      }
    })
    await resend.batch.send(emails)
    sentCount += batch.length
  }

  await supabase
    .from('newsletter_campaigns')
    .update({ status: 'sent', sent_at: new Date().toISOString(), recipient_count: sentCount })
    .eq('id', id)

  revalidatePath('/admin/newsletter')
  return sentCount
}

// ─── Image search ─────────────────────────────────────────────────────────────

export async function searchProductImages(query: string) {
  await requireAdmin()
  const supabase = createAdminClient()

  let productIds: string[] = []

  if (query.trim()) {
    const { data: products } = await supabase
      .from('products')
      .select('id, title')
      .ilike('title', `%${query.trim()}%`)
      .limit(30)
    productIds = products?.map(p => p.id) ?? []
    if (productIds.length === 0) return []
  }

  const q = supabase
    .from('product_images')
    .select('url, alt_text, product_id, products!product_images_product_id_fkey!inner(title)')
    .order('position', { ascending: true })
    .limit(query.trim() ? 48 : 24)

  if (productIds.length > 0) {
    q.in('product_id', productIds)
  }

  const { data } = await q

  return (data ?? []).map(img => ({
    url: img.url,
    alt: img.alt_text ?? '',
    productTitle: (img.products as unknown as { title: string } | null)?.title ?? '',
  }))
}
