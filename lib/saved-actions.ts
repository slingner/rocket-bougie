'use server'

import { getCurrentCustomer } from './auth'
import type { CartItem } from './cart'
import { all, insertRow, nowIso, parseList, run } from './db/client'

export async function getSavedItems(): Promise<CartItem[]> {
  const customer = await getCurrentCustomer()
  if (!customer) return []

  const rows = await all<{
    variant_id: string; product_id: string; handle: string; title: string; variant_title: string | null
    price: number; image_url: string | null; tags: string
  }>(`SELECT * FROM saved_for_later WHERE customer_id = ? ORDER BY saved_at DESC`, [customer.id])

  return rows.map(row => ({
    variantId: row.variant_id,
    productId: row.product_id,
    handle: row.handle,
    title: row.title,
    variantTitle: row.variant_title,
    price: row.price,
    imageUrl: row.image_url,
    quantity: 1,
    tags: parseList(row.tags),
  }))
}

export async function upsertSavedItem(item: CartItem): Promise<void> {
  const customer = await getCurrentCustomer()
  if (!customer) return

  await insertRow('saved_for_later', {
    id: crypto.randomUUID(),
    customer_id: customer.id,
    variant_id: item.variantId,
    product_id: item.productId,
    handle: item.handle,
    title: item.title,
    variant_title: item.variantTitle,
    price: item.price,
    image_url: item.imageUrl,
    tags: item.tags,
    saved_at: nowIso(),
  }, `ON CONFLICT (customer_id, variant_id) DO UPDATE SET
    price = excluded.price, title = excluded.title, variant_title = excluded.variant_title, image_url = excluded.image_url`)
}

export async function deleteSavedItem(variantId: string): Promise<void> {
  const customer = await getCurrentCustomer()
  if (customer) await run(`DELETE FROM saved_for_later WHERE customer_id = ? AND variant_id = ?`, [customer.id, variantId])
}
