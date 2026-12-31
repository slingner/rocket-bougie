'use server'

import { requireAdmin } from '@/lib/admin-auth'
import { SITE_URL } from '@/lib/site'
import { all, contains, nowIso } from '@/lib/db/client'
import {
  addCampaign, findCampaign, listSubscribers, removeDraft, removeSubscriber, saveSubscriber, updateDraft,
} from '@/lib/db/newsletter'
import { FROM_EMAIL, sendEmails } from '@/lib/resend'
import { revalidatePath } from 'next/cache'
import { buildTemplateHtml, type TemplateId } from './email-templates'

// ─── Subscribers ────────────────────────────────────────────────────────────

export async function addSubscriber(email: string, name?: string) {
  await requireAdmin()
  await saveSubscriber(email, name || null, 'admin')
  revalidatePath('/admin/newsletter')
}

export async function deleteSubscriber(id: string) {
  await requireAdmin()
  await removeSubscriber(id)
  revalidatePath('/admin/newsletter')
}

// ─── Campaigns ───────────────────────────────────────────────────────────────

export async function createCampaign(
  subject: string,
  contentHtml: string,
  previewText?: string,
  templateId: TemplateId = 'classic',
  imageUrl?: string
) {
  await requireAdmin()
  const id = await addCampaign({
    subject,
    content_html: contentHtml,
    preview_text: previewText || null,
    template_id: templateId,
    image_url: imageUrl || null,
  })
  revalidatePath('/admin/newsletter')
  return id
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
  await updateDraft(id, {
    subject,
    content_html: contentHtml,
    preview_text: previewText || null,
    template_id: templateId,
    image_url: imageUrl !== undefined ? (imageUrl || null) : undefined,
  })
  revalidatePath('/admin/newsletter')
}

export async function deleteCampaign(id: string) {
  await requireAdmin()
  await removeDraft(id)
  revalidatePath('/admin/newsletter')
}

export async function sendCampaign(id: string): Promise<number> {
  await requireAdmin()

  const campaign = await findCampaign(id)
  if (campaign?.status !== 'draft') throw new Error('Campaign not found or already sent')

  const subscribers = await listSubscribers({ activeOnly: true })
  if (subscribers.length === 0) throw new Error('No active subscribers')

  const physicalAddress = process.env.BUSINESS_ADDRESS ?? 'San Francisco, CA'

  const BATCH_SIZE = 100
  let sentCount = 0

  for (let i = 0; i < subscribers.length; i += BATCH_SIZE) {
    const batch = subscribers.slice(i, i + BATCH_SIZE)
    const emails = batch.map(sub => {
      const unsubscribeUrl = `${SITE_URL}/unsubscribe?token=${sub.unsubscribe_token}`
      return {
        from: FROM_EMAIL,
        to: sub.email,
        subject: campaign.subject,
        html: buildTemplateHtml(campaign.template_id as TemplateId, {
          subject: campaign.subject,
          previewText: campaign.preview_text,
          bodyContent: campaign.content_html,
          imageUrl: campaign.image_url,
          siteUrl: SITE_URL,
          unsubscribeUrl,
          physicalAddress,
        }),
      }
    })
    await sendEmails(emails)
    sentCount += batch.length
  }

  await updateDraft(id, { status: 'sent', sent_at: nowIso(), recipient_count: sentCount })

  revalidatePath('/admin/newsletter')
  return sentCount
}

// ─── Image search ─────────────────────────────────────────────────────────────

export async function searchProductImages(query: string) {
  await requireAdmin()
  const text = query.trim()
  const images = await all<{ url: string; alt_text: string | null; title: string }>(
    `SELECT i.url, i.alt_text, p.title FROM product_images i JOIN products p ON p.id = i.product_id
     WHERE p.title LIKE ? ESCAPE '\\' ORDER BY i.position, i.rowid LIMIT ?`,
    [contains(text), text ? 48 : 24]
  )
  return images.map(({ url, alt_text, title }) => ({ url, alt: alt_text ?? '', productTitle: title }))
}
