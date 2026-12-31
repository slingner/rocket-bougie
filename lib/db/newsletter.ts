// Newsletter subscribers and campaigns.

import { all, first, insertRow, run, updateRows } from './client'

export type Subscriber = {
  id: string
  email: string
  name: string | null
  status: 'subscribed' | 'unsubscribed'
  source: string | null
  unsubscribe_token: string
  welcome_discount_code_id: string | null
  subscribed_at: string
  unsubscribed_at: string | null
}

/** Add someone, or subscribe them again if they were on the list before. */
export async function saveSubscriber(email: string, name: string | null, source: string): Promise<Subscriber> {
  return (await first<Subscriber>(
    `INSERT INTO newsletter_subscribers (id, email, name, source, unsubscribe_token) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (email) DO UPDATE SET name = excluded.name, source = excluded.source, status = 'subscribed'
     RETURNING *`,
    [crypto.randomUUID(), email.toLowerCase().trim(), name, source, crypto.randomUUID()]
  ))!
}

export async function setWelcomeCode(subscriberId: string, discountCodeId: string): Promise<void> {
  await updateRows('newsletter_subscribers', { welcome_discount_code_id: discountCodeId }, 'id = ?', [subscriberId])
}

export async function unsubscribe(token: string): Promise<void> {
  await updateRows('newsletter_subscribers',
    { status: 'unsubscribed', unsubscribed_at: new Date().toISOString() }, 'unsubscribe_token = ?', [token])
}

export function listSubscribers({ activeOnly = false } = {}): Promise<Subscriber[]> {
  return all<Subscriber>(
    `SELECT * FROM newsletter_subscribers ${activeOnly ? `WHERE status = 'subscribed'` : ''} ORDER BY subscribed_at DESC`
  )
}

export async function removeSubscriber(id: string): Promise<void> {
  await run(`DELETE FROM newsletter_subscribers WHERE id = ?`, [id])
}

export type Campaign = {
  id: string
  subject: string
  preview_text: string | null
  content_html: string
  template_id: string
  image_url: string | null
  status: 'draft' | 'sent'
  sent_at: string | null
  recipient_count: number | null
  created_at: string
}

export function listCampaigns(): Promise<Campaign[]> {
  return all<Campaign>(`SELECT * FROM newsletter_campaigns ORDER BY created_at DESC`)
}

export function findCampaign(id: string): Promise<Campaign | null> {
  return first<Campaign>(`SELECT * FROM newsletter_campaigns WHERE id = ?`, [id])
}

type CampaignFields = Pick<Campaign, 'subject' | 'preview_text' | 'content_html'> & Partial<Pick<Campaign, 'template_id' | 'image_url'>>

/** Save a new draft. Returns its id. */
export async function addCampaign(fields: CampaignFields): Promise<string> {
  const id = crypto.randomUUID()
  await insertRow('newsletter_campaigns', { id, ...fields })
  return id
}

/** Change a draft. Campaigns that were sent stay as they were. */
export async function updateDraft(id: string, fields: Partial<CampaignFields & Pick<Campaign, 'status' | 'sent_at' | 'recipient_count'>>): Promise<void> {
  await updateRows('newsletter_campaigns', { ...fields, updated_at: new Date().toISOString() }, `id = ? AND status = 'draft'`, [id])
}

export async function removeDraft(id: string): Promise<void> {
  await run(`DELETE FROM newsletter_campaigns WHERE id = ? AND status = 'draft'`, [id])
}
