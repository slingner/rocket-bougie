// Review links, and the reviews in the admin. What shoppers see comes from products.ts.

import { all, first, insertRow, updateRows } from './client'

/** What a review link is for, or null if there's no such link. */
export function getReviewByToken(token: string) {
  return first<{ id: string; token_used: number; customer_name: string; product_title: string | null; image_url: string | null }>(
    `SELECT r.id, r.token_used, r.customer_name, p.title AS product_title,
       (SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY i.position LIMIT 1) AS image_url
     FROM reviews r LEFT JOIN products p ON p.id = r.product_id WHERE r.review_token = ?`,
    [token]
  )
}

/** Save a customer's review. Returns false if the link was already used. */
export async function submitReview(id: string, review: { rating: number; body: string | null; customer_name: string }): Promise<boolean> {
  const { meta } = await updateRows('reviews', { ...review, token_used: true, status: 'pending' }, 'id = ? AND token_used = 0', [id])
  return meta.changes > 0
}

/** Make a review link for something in an order. Returns its token, or null if it already has one. */
export async function createReviewLink(
  item: { id: string; product_id: string }, customer: { customer_email: string; customer_name: string }
): Promise<string | null> {
  if (await first(`SELECT 1 FROM reviews WHERE order_item_id = ?`, [item.id])) return null
  const review_token = crypto.randomUUID()
  await insertRow('reviews', { id: crypto.randomUUID(), product_id: item.product_id, order_item_id: item.id, review_token, ...customer })
  return review_token
}

export type AdminReview = {
  id: string
  rating: number | null
  body: string | null
  customer_name: string
  status: 'pending' | 'approved' | 'rejected'
  token_used: number
  created_at: string
  product_title: string | null
  product_handle: string | null
}

export function listReviews(): Promise<AdminReview[]> {
  return all<AdminReview>(
    `SELECT r.id, r.rating, r.body, r.customer_name, r.status, r.token_used, r.created_at,
       p.title AS product_title, p.handle AS product_handle
     FROM reviews r LEFT JOIN products p ON p.id = r.product_id ORDER BY r.created_at DESC`
  )
}
