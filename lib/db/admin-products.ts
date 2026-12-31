// Everything about products, for the admin and for Etsy and Faire. The storefront uses
// products.ts, which leaves out what shoppers shouldn't see.

import { all, batch, first, isIn, nowIso, parseList, updateRows, updateStatement, type Param } from './client'
import type { SiteVariant } from '@/lib/etsy-utils'

export type AdminVariant = SiteVariant & {
  product_id: string
  compare_at_price: number | null
  wholesale_price: number | null
  retail_price: number | null
  image_id: string | null
  shipping_profile_id: string | null
  created_at: string
}

export type AdminImage = {
  id: string
  url: string
  position: number
  alt_text: string | null
  synced_to_faire: boolean
  faire_image_id: string | null
  etsy_image_id: string | null
}

export type AdminProduct = {
  id: string
  handle: string
  title: string
  description: string | null
  product_type: string | null
  tags: string[]
  fulfillment_service: string
  seo_title: string | null
  seo_description: string | null
  hidden: boolean
  video_url: string | null
  thumbnail_image_id: string | null
  faire_product_id: string | null
  etsy_listing_id: string | null
  etsy_paused: boolean
  etsy_stock_problem: string | null
  etsy_photo_problem: string | null
  created_at: string
  updated_at: string
  product_variants: AdminVariant[]
  /** In display order */
  product_images: AdminImage[]
}

const json = (columns: string[], alias: string) => `json_object(${columns.map(c => `'${c}', ${alias}.${c}`).join(', ')})`

const VARIANT_COLUMNS = [
  'id', 'product_id', 'sku', 'option1_name', 'option1_value', 'option2_name', 'option2_value', 'option3_name', 'option3_value',
  'price', 'compare_at_price', 'wholesale_price', 'retail_price', 'inventory_quantity', 'inventory_policy',
  'image_id', 'shipping_profile_id', 'created_at',
]
const IMAGE_COLUMNS = ['id', 'url', 'position', 'alt_text', 'synced_to_faire', 'faire_image_id', 'etsy_image_id']

type Row = Omit<AdminProduct, 'tags' | 'hidden' | 'etsy_paused' | 'product_variants' | 'product_images'> & {
  tags: string
  hidden: number
  etsy_paused: number
  product_variants: string
  product_images: string
}

/** Products in alphabetical order. The condition is written by us, never by a visitor. */
export async function listAdminProducts(condition = '1', params: Param[] = [], order = 'p.title COLLATE NOCASE'): Promise<AdminProduct[]> {
  const rows = await all<Row>(
    `SELECT p.*,
       (SELECT json_group_array(${json(VARIANT_COLUMNS, 'v')} ORDER BY v.rowid)
        FROM product_variants v WHERE v.product_id = p.id) AS product_variants,
       (SELECT json_group_array(${json(IMAGE_COLUMNS, 'i')} ORDER BY i.position)
        FROM product_images i WHERE i.product_id = p.id) AS product_images
     FROM products p WHERE ${condition} ORDER BY ${order}`,
    params
  )
  return rows.map(row => ({
    ...row,
    tags: parseList(row.tags),
    hidden: !!row.hidden,
    etsy_paused: !!row.etsy_paused,
    product_variants: parseList<AdminVariant>(row.product_variants),
    product_images: parseList<AdminImage>(row.product_images)
      .map(image => ({ ...image, synced_to_faire: !!image.synced_to_faire })),
  }))
}

export async function getAdminProduct(id: string): Promise<AdminProduct | null> {
  return (await listAdminProducts('p.id = ?', [id]))[0] ?? null
}

/** Products linked to a listing on Etsy or Faire. Leave out the ids for all of them. */
export function listLinkedProducts(marketplace: 'etsy' | 'faire', ids?: string[]): Promise<AdminProduct[]> {
  const linked = marketplace === 'etsy' ? 'p.etsy_listing_id IS NOT NULL' : 'p.faire_product_id IS NOT NULL'
  return ids
    ? listAdminProducts(`${linked} AND ${isIn('p.id')}`, [JSON.stringify(ids)])
    : listAdminProducts(linked)
}

export async function updateProduct(id: string, fields: Parameters<typeof updateRows>[1]): Promise<void> {
  await updateRows('products', { ...fields, updated_at: nowIso() }, 'id = ?', [id])
}

export async function isHandleTaken(handle: string): Promise<boolean> {
  return !!(await first(`SELECT 1 FROM products WHERE handle = ?`, [handle]))
}

/** Make the same change to several products. */
export async function updateProducts(ids: string[], fields: Parameters<typeof updateRows>[1]): Promise<void> {
  await updateRows('products', { ...fields, updated_at: nowIso() }, isIn('id'), [JSON.stringify(ids)])
}

export async function updateVariant(id: string, fields: Parameters<typeof updateRows>[1]): Promise<void> {
  await updateRows('product_variants', { ...fields, updated_at: nowIso() }, 'id = ?', [id])
}

/** Another product that already has this link, or null. */
export function findLinkedElsewhere(column: 'etsy_listing_id' | 'faire_product_id', link: string, productId = '') {
  return first<{ title: string }>(`SELECT title FROM products WHERE ${column} = ? AND id <> ?`, [link, productId])
}

export async function listProductTypes(): Promise<string[]> {
  const rows = await all<{ product_type: string }>(
    `SELECT DISTINCT product_type FROM products WHERE product_type <> '' ORDER BY product_type`
  )
  return rows.map(row => row.product_type)
}

/** Every tag, with how many products have it. */
export function listTagCounts(): Promise<{ tag: string; count: number }[]> {
  return all(`SELECT t.value AS tag, count(*) AS count FROM products, json_each(products.tags) t GROUP BY t.value ORDER BY t.value`)
}

/** Change the tags of every product given. */
export async function changeTags(products: { id: string; tags: string[] }[], change: (tags: string[]) => string[]): Promise<void> {
  await batch(products.map(({ id, tags }) =>
    updateStatement('products', { tags: change(tags), updated_at: nowIso() }, 'id = ?', [id])
  ))
}
