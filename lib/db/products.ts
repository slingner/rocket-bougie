// What shoppers can see of the products, collections and reviews. Hidden products, wholesale
// prices and unapproved reviews never leave this file. The admin has its own queries.

import { all, contains, first, isIn, parseList, type Param } from './client'

export type ProductVariant = {
  id: string
  sku: string | null
  option1_name: string | null
  option1_value: string | null
  option2_name: string | null
  option2_value: string | null
  option3_value: string | null
  price: number
  compare_at_price: number | null
  inventory_quantity: number
  inventory_policy: string
  image_id: string | null
}

export type ProductImage = { id: string; url: string; alt_text: string | null; position: number }

export type Product = {
  id: string
  handle: string
  title: string
  description: string | null
  product_type: string | null
  tags: string[]
  fulfillment_service: string
  seo_title: string | null
  seo_description: string | null
  video_url: string | null
  thumbnail_image_id: string | null
  created_at: string
  updated_at: string
  product_variants: ProductVariant[]
  /** In display order */
  product_images: ProductImage[]
}

const json = (columns: string[], alias: string) => `json_object(${columns.map(c => `'${c}', ${alias}.${c}`).join(', ')})`

const VARIANT_COLUMNS = [
  'id', 'sku', 'option1_name', 'option1_value', 'option2_name', 'option2_value', 'option3_value',
  'price', 'compare_at_price', 'inventory_quantity', 'inventory_policy', 'image_id',
]

const SELECT_PRODUCT = `
  SELECT p.id, p.handle, p.title, p.description, p.product_type, p.tags, p.fulfillment_service,
    p.seo_title, p.seo_description, p.video_url, p.thumbnail_image_id, p.created_at, p.updated_at,
    (SELECT json_group_array(${json(VARIANT_COLUMNS, 'v')} ORDER BY v.rowid)
     FROM product_variants v WHERE v.product_id = p.id) AS product_variants,
    (SELECT json_group_array(${json(['id', 'url', 'alt_text', 'position'], 'i')} ORDER BY i.position)
     FROM product_images i WHERE i.product_id = p.id) AS product_images
  FROM products p WHERE p.hidden = 0`

type ProductRow = Omit<Product, 'tags' | 'product_variants' | 'product_images'>
  & Record<'tags' | 'product_variants' | 'product_images', string>

/** True when a product has any of the tags. The list goes in as one JSON value. */
const HAS_ANY_TAG = `EXISTS (SELECT 1 FROM json_each(p.tags) t WHERE ${isIn('t.value')})`

async function selectProducts(conditions: string[], params: Param[], end = 'ORDER BY p.rowid'): Promise<Product[]> {
  const rows = await all<ProductRow>(`${SELECT_PRODUCT} ${conditions.map(c => `AND ${c}`).join(' ')} ${end}`, params)
  return rows.map(row => ({
    ...row,
    tags: parseList(row.tags),
    product_variants: parseList<ProductVariant>(row.product_variants),
    product_images: parseList<ProductImage>(row.product_images),
  }))
}

export async function getProductByHandle(handle: string): Promise<Product | null> {
  return (await selectProducts(['p.handle = ?'], [handle]))[0] ?? null
}

export async function getProductById(id: string): Promise<Product | null> {
  return (await selectProducts(['p.id = ?'], [id]))[0] ?? null
}

export function listProducts(): Promise<Product[]> {
  return selectProducts([], [], 'ORDER BY p.title COLLATE NOCASE')
}

export function listNewestProducts(limit: number, tags?: string[]): Promise<Product[]> {
  return tags
    ? selectProducts([HAS_ANY_TAG], [JSON.stringify(tags), limit], 'ORDER BY p.created_at DESC LIMIT ?')
    : selectProducts([], [limit], 'ORDER BY p.created_at DESC LIMIT ?')
}

export function listProductsWithTag(tag: string, limit: number): Promise<Product[]> {
  return selectProducts([HAS_ANY_TAG], [JSON.stringify([tag]), limit], 'ORDER BY p.rowid LIMIT ?')
}

/** Up to 4 others to show with a product: the same type first, then ones that share a tag. */
export function listRelatedProducts(product: Product): Promise<Product[]> {
  return selectProducts(
    [`p.id <> ?`, `(p.product_type = ? OR ${HAS_ANY_TAG})`],
    [product.id, product.product_type, JSON.stringify(product.tags), product.product_type],
    'ORDER BY p.product_type IS NOT ?, p.rowid LIMIT 4'
  )
}

export function searchVisibleProducts(text: string, limit: number): Promise<Product[]> {
  const like = contains(text)
  return selectProducts(
    [`(p.title LIKE ? ESCAPE '\\' OR p.product_type LIKE ? ESCAPE '\\' OR ${HAS_ANY_TAG})`],
    [like, like, JSON.stringify([text]), limit],
    'ORDER BY p.title COLLATE NOCASE LIMIT ?'
  )
}

const SORTS = {
  newest: 'p.created_at DESC',
  name_asc: 'p.title COLLATE NOCASE',
  name_desc: 'p.title COLLATE NOCASE DESC',
}

/** Every product that has at least one tag from each of the lists. */
export function filterProducts(tagLists: string[][], sort: keyof typeof SORTS): Promise<Product[]> {
  return selectProducts(
    tagLists.map(() => HAS_ANY_TAG),
    tagLists.map(tags => JSON.stringify(tags)),
    `ORDER BY ${SORTS[sort]}, p.id`
  )
}

// ── Collections ──

export type Collection = {
  id: string
  name: string
  slug: string
  description: string | null
  sort_order: number
  tags: string[]
  thumbnail_url: string | null
  title_uppercase: boolean
  hidden: boolean
}

export async function listCollections({ includeHidden = false } = {}): Promise<Collection[]> {
  const rows = await all<Omit<Collection, 'tags' | 'title_uppercase' | 'hidden'> & { tags: string; title_uppercase: number; hidden: number }>(
    `SELECT id, name, slug, description, sort_order, tags, thumbnail_url, title_uppercase, hidden
     FROM collections ${includeHidden ? '' : 'WHERE hidden = 0'} ORDER BY sort_order, rowid`
  )
  return rows.map(c => ({ ...c, tags: parseList(c.tags), title_uppercase: !!c.title_uppercase, hidden: !!c.hidden }))
}

// ── Reviews ──

export function listReviewsForProduct(productId: string) {
  return all<{ rating: number | null; body: string | null; customer_name: string; created_at: string }>(
    `SELECT rating, body, customer_name, created_at FROM reviews
     WHERE product_id = ? AND status = 'approved' ORDER BY created_at DESC`,
    [productId]
  )
}

export function listTestimonials() {
  return all<{ id: string; customer_name: string; rating: number; body: string }>(
    `SELECT id, customer_name, rating, body FROM reviews
     WHERE status = 'approved' AND body <> '' ORDER BY created_at DESC`
  )
}

/** Where a renamed product lives now, or null if it's hidden or gone. */
export async function getHandle(productId: string): Promise<string | null> {
  return (await first<{ handle: string }>(`SELECT handle FROM products WHERE id = ? AND hidden = 0`, [productId]))?.handle ?? null
}
