'use server'

import { requireAdmin } from '@/lib/admin-auth'
import { SITE_URL } from '@/lib/site'
import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { revalidateStorefront } from '@/lib/revalidate'
import { batch, first, insertStatement, insertRow, isIn, nowIso, run, statement, updateRows, updateStatement, all, contains } from '@/lib/db/client'
import * as products from '@/lib/db/admin-products'
import type { AdminProduct } from '@/lib/db/admin-products'
import { addDiscountCode, getDiscountCode } from '@/lib/db/discounts'
import * as orders from '@/lib/db/orders'
import { listCollections } from '@/lib/db/products'
import { createReviewLink } from '@/lib/db/reviews'
import * as stock from '@/lib/db/stock'
import { getStripe } from '@/lib/stripe'
import { FROM_EMAIL, sendEmail } from '@/lib/resend'
import { shippingNotificationHtml, shippingNotificationSubject } from '@/emails/shipping-notification'
import { reviewRequestHtml, reviewRequestSubject } from '@/emails/review-request'
import { sendStockToEtsy } from '@/lib/etsy-stock'
import { sendNewPhotos } from '@/lib/etsy-photos'
import { copyPhoto, createUploadLink, deleteFiles, showInEmails, type UploadLink } from '@/lib/photo-storage'

// ---- Orders ----

export async function updateOrder(id: string, data: {
  status?: string
  fulfillment_status?: string
  tracking_number?: string
  tracking_url?: string
}, { emailCustomer = true }: { emailCustomer?: boolean } = {}) {
  await requireAdmin()

  // The order as it was, to tell whether it's being fulfilled for the first time
  const currentOrder = await orders.getOrder(id)
  await orders.updateOrder(id, data)

  revalidatePath(`/admin/orders/${id}`)
  revalidatePath('/admin/orders')

  // Send shipping notification when an order is marked fulfilled for the first time,
  // unless the admin unchecked "Email the customer"
  const sendCustomerEmails = emailCustomer &&
    data.fulfillment_status === 'fulfilled' &&
    currentOrder?.fulfillment_status !== 'fulfilled'

  if (sendCustomerEmails && currentOrder?.email) {
    try {
      await sendEmail({
        from: FROM_EMAIL,
        to: currentOrder.email,
        subject: shippingNotificationSubject(currentOrder.order_number),
        html: shippingNotificationHtml({
          orderNumber: currentOrder.order_number,
          trackingNumber: data.tracking_number || null,
          trackingUrl: data.tracking_url || null,
          items: currentOrder.order_items,
          shippingName: currentOrder.shipping_name,
          shippingAddress1: currentOrder.shipping_address1,
          shippingAddress2: currentOrder.shipping_address2,
          shippingCity: currentOrder.shipping_city,
          shippingState: currentOrder.shipping_state,
          shippingZip: currentOrder.shipping_zip,
        }),
      })
    } catch (emailErr) {
      console.error('Failed to send shipping notification:', emailErr)
    }

    // Create review tokens for each order item and send review request email
    try {
      const reviewItems: Array<{ productTitle: string; imageUrl: string | null; reviewUrl: string }> = []

      for (const { id, product_id, title, image_url } of currentOrder.order_items) {
        // Only for products that still exist, and only once
        const token = product_id && await createReviewLink({ id, product_id }, {
          customer_email: currentOrder.email,
          customer_name: currentOrder.shipping_name ?? '',
        })
        if (token) reviewItems.push({ productTitle: title, imageUrl: image_url, reviewUrl: `${SITE_URL}/review/${token}` })
      }

      if (reviewItems.length > 0) {
        const sendAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        await sendEmail({
          from: FROM_EMAIL,
          to: currentOrder.email,
          subject: reviewRequestSubject(),
          html: reviewRequestHtml(reviewItems),
          scheduledAt: sendAt.toISOString(),
        })
      }
    } catch (reviewErr) {
      console.error('Failed to send review request:', reviewErr)
    }
  }
}

// ---- Products ----

/** Delete photos and videos that were taken off their product, and take them off past orders and collections too. */
async function deleteMedia(urls: string[]): Promise<void> {
  if (urls.length === 0) return
  const list = JSON.stringify(urls)
  await batch([
    updateStatement('order_items', { image_url: null }, isIn('image_url'), [list]),
    updateStatement('collections', { thumbnail_url: null }, isIn('thumbnail_url'), [list]),
    updateStatement('saved_for_later', { image_url: null }, isIn('image_url'), [list]),
    updateStatement('newsletter_campaigns', { image_url: null }, isIn('image_url'), [list]),
  ])
  await deleteFiles(urls)
}

/** Delete a photo, and show another one everywhere it was used. */
async function replacePhoto(url: string, other: string): Promise<void> {
  // Emails already sent keep the old address: review requests show an order's photos, newsletters bigger ones
  const [ordered, inNewsletter] = await Promise.all([
    first(`SELECT 1 FROM order_items WHERE image_url = ? LIMIT 1`, [url]),
    first(`SELECT 1 FROM newsletter_campaigns WHERE status = 'sent' AND (image_url = ?1 OR instr(content_html, ?1)) LIMIT 1`, [url]),
  ])
  await batch([
    updateStatement('order_items', { image_url: other }, 'image_url = ?', [url]),
    updateStatement('collections', { thumbnail_url: other }, 'thumbnail_url = ?', [url]),
    updateStatement('saved_for_later', { image_url: other }, 'image_url = ?', [url]),
    updateStatement('newsletter_campaigns', { image_url: other }, 'image_url = ?', [url]),
    statement(`UPDATE newsletter_campaigns SET content_html = replace(content_html, ?1, ?2) WHERE instr(content_html, ?1)`, [url, other]),
  ])
  await deleteFiles([url])
  if (ordered) await showInEmails(url, other, 320)
  if (inNewsletter) await showInEmails(url, other, 1440)
}

export async function updateVariantImageId(variantId: string, imageId: string | null, productId: string) {
  await requireAdmin()
  await products.updateVariant(variantId, { image_id: imageId })
  revalidatePath(`/admin/products/${productId}`)
  revalidateStorefront()
}

export async function toggleHidden(id: string, hidden: boolean) {
  await requireAdmin()
  await products.updateProduct(id, { hidden })
  revalidatePath('/admin/products')
  revalidateStorefront()
}

export async function updateProduct(id: string, data: {
  title?: string
  handle?: string
  description?: string
  product_type?: string
  tags?: string[]
  hidden?: boolean
  seo_title?: string
  seo_description?: string
  thumbnail_image_id?: string | null
}) {
  await requireAdmin()
  await products.updateProduct(id, data)
  revalidatePath(`/admin/products/${id}`)
  revalidatePath('/admin/products')
  revalidateStorefront()
}

export async function createBlankProduct(): Promise<string> {
  await requireAdmin()
  const id = crypto.randomUUID()
  await insertRow('products', { id, title: 'Untitled product', handle: `untitled-${Date.now()}`, hidden: true })
  revalidatePath('/admin/products')
  return id
}

export async function deleteProducts(ids: string[]) {
  await requireAdmin()
  if (ids.length === 0) return
  const list = JSON.stringify(ids)
  const media = await all<{ url: string }>(
    `SELECT url FROM product_images WHERE ${isIn('product_id')}
     UNION SELECT video_url FROM products WHERE ${isIn('id')} AND video_url IS NOT NULL`, [list, list]
  )
  await run(`DELETE FROM products WHERE ${isIn('id')}`, [list])
  await deleteMedia(media.map(m => m.url))
  revalidatePath('/admin/products')
  revalidateStorefront()
}

export type BulkEdit =
  | { action: 'hide' | 'show' }
  | { action: 'add-tag' | 'remove-tag'; tag: string }
  | { action: 'type'; type: string }
  | { action: 'price'; price: number }

/** Makes the same change to every product given. */
export async function bulkEditProducts(ids: string[], change: BulkEdit) {
  await requireAdmin()
  if (ids.length === 0) return
  const idList = JSON.stringify(ids)

  if (change.action === 'add-tag' || change.action === 'remove-tag') {
    const tag = change.tag.trim()
    if (!tag) throw new Error('No tag given')
    const add = change.action === 'add-tag'
    const toChange = (await products.listAdminProducts(isIn('p.id'), [idList])).filter(p => p.tags.includes(tag) !== add)
    await products.changeTags(toChange, tags => add ? [...tags, tag] : tags.filter(t => t !== tag))
    revalidatePath('/admin/tags')
  } else if (change.action === 'price') {
    const price = Math.round(change.price * 100) / 100
    if (!(price > 0)) throw new Error('Not a valid price')
    // One price would be wrong for a print with several sizes
    const several = await all(
      `SELECT product_id FROM product_variants WHERE ${isIn('product_id')} GROUP BY product_id HAVING count(*) > 1`, [idList]
    )
    if (several.length) throw new Error('Some of these products have more than one size or option')
    await updateRows('product_variants', { price, updated_at: nowIso() }, isIn('product_id'), [idList])
  } else {
    await products.updateProducts(ids, change.action === 'type' ? { product_type: change.type } : { hidden: change.action === 'hide' })
  }

  revalidatePath('/admin/products')
  revalidateStorefront()
}

export async function duplicateProduct(id: string): Promise<string> {
  await requireAdmin()
  const source = await products.getAdminProduct(id)
  if (!source) throw new Error('Product not found')

  const newId = crypto.randomUUID()
  // The copy gets its own photos, so deleting one from either product leaves the other alone
  const photos = await Promise.all(source.product_images.map(async ({ url, position }) => ({ url: await copyPhoto(url, newId), position })))
  await batch([
    insertStatement('products', {
      id: newId,
      title: `${source.title} (Copy)`,
      handle: `${source.handle}-copy-${Date.now()}`,
      description: source.description,
      product_type: source.product_type,
      tags: source.tags,
      seo_title: source.seo_title,
      seo_description: source.seo_description,
      hidden: true,
    }),
    ...source.product_variants.map(v => insertStatement('product_variants', {
      id: crypto.randomUUID(),
      product_id: newId,
      option1_name: v.option1_name,
      option1_value: v.option1_value,
      option2_name: v.option2_name,
      option2_value: v.option2_value,
      price: v.price,
      compare_at_price: v.compare_at_price,
      wholesale_price: v.wholesale_price,
      retail_price: v.retail_price,
      sku: v.sku,
      inventory_quantity: 0, // a copy has no stock of its own yet
      inventory_policy: v.inventory_policy,
    })),
    ...photos.map(({ url, position }) =>
      insertStatement('product_images', { id: crypto.randomUUID(), product_id: newId, url, position })),
  ])

  revalidatePath('/admin/products')
  revalidateStorefront()
  return newId
}

export async function upsertVariants(
  productId: string,
  variants: Array<{
    id?: string
    option1_name?: string | null
    option1_value?: string | null
    option2_name?: string | null
    option2_value?: string | null
    price: number
    compare_at_price?: number | null
    wholesale_price?: number | null
    retail_price?: number | null
    sku?: string | null
    inventory_quantity?: number
    inventory_policy?: string
    image_id?: string | null
  }>
) {
  await requireAdmin()

  // Options that aren't in the list any more are deleted. It all happens together or not at all
  const keepIds = variants.flatMap(v => v.id ?? [])
  await batch([
    statement(`DELETE FROM product_variants WHERE product_id = ? AND NOT ${isIn('id')}`, [productId, JSON.stringify(keepIds)]),
    ...variants.map(({ id, ...fields }) => id
      ? updateStatement('product_variants', { ...fields, updated_at: nowIso() }, 'id = ? AND product_id = ?', [id, productId])
      : insertStatement('product_variants', { ...fields, id: crypto.randomUUID(), product_id: productId })),
  ])

  after(() => sendStockToEtsy({ productIds: [productId] }))
  revalidatePath(`/admin/products/${productId}`)
  revalidateStorefront()
}

export async function deleteVariant(id: string, productId: string) {
  await requireAdmin()
  await run(`DELETE FROM product_variants WHERE id = ?`, [id])
  revalidatePath(`/admin/products/${productId}`)
  revalidateStorefront()
}

export async function deleteImage(id: string, productId: string) {
  await requireAdmin()
  const [deleted] = await all<{ url: string }>(`DELETE FROM product_images WHERE id = ? RETURNING url`, [id])
  const other = await first<{ url: string }>(`SELECT url FROM product_images WHERE product_id = ? ORDER BY position LIMIT 1`, [productId])
  if (deleted && other) await replacePhoto(deleted.url, other.url)
  else if (deleted) await deleteMedia([deleted.url])
  revalidatePath(`/admin/products/${productId}`)
  revalidateStorefront()
}

export async function reorderImages(productId: string, orderedIds: string[]) {
  await requireAdmin()
  await batch(orderedIds.map((id, i) =>
    updateStatement('product_images', { position: i + 1 }, 'id = ? AND product_id = ?', [id, productId])
  ))
  revalidatePath(`/admin/products/${productId}`)
  revalidateStorefront()
}

/** A link that lets the browser send a photo straight to storage, since photos can be too big to pass through the server. */
export async function createPhotoUpload(productId: string, fileName: string): Promise<UploadLink> {
  await requireAdmin()
  const ext = fileName.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase() ?? 'jpg'
  return createUploadLink(`product-images/products/${productId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`)
}

/** Add an uploaded photo to the end of a product's photos. */
export async function addProductImage(productId: string, url: string): Promise<void> {
  await requireAdmin()
  await run(
    `INSERT INTO product_images (id, product_id, url, position)
     SELECT ?, ?, ?, coalesce(max(position), 0) + 1 FROM product_images WHERE product_id = ?`,
    [crypto.randomUUID(), productId, url, productId]
  )
  after(() => sendNewPhotos(productId))

  revalidatePath(`/admin/products/${productId}`)
  revalidateStorefront()
}

/** A link that lets the browser send a product's video straight to storage. */
export async function createVideoUpload(productId: string): Promise<UploadLink> {
  await requireAdmin()
  return createUploadLink(`product-videos/${productId}/${Date.now()}.mp4`) // a new name each time, so browsers don't show an old copy
}

/** Save an uploaded video on a product, or pass null to remove it. The old one is deleted. */
export async function setProductVideo(productId: string, video_url: string | null): Promise<void> {
  await requireAdmin()
  const old = (await products.getAdminProduct(productId))?.video_url
  await products.updateProduct(productId, { video_url })
  if (old && old !== video_url) await deleteMedia([old])
  revalidatePath(`/admin/products/${productId}`)
  revalidateStorefront()
}

// ---- Product search ----

export async function searchProductTitles(query: string): Promise<string[]> {
  await requireAdmin()
  if (!query.trim()) return []
  const rows = await all<{ title: string }>(
    `SELECT title FROM products WHERE title LIKE ? ESCAPE '\\' ORDER BY title COLLATE NOCASE LIMIT 8`, [contains(query)]
  )
  return rows.map(row => row.title)
}

// ---- Tags ----

export async function getAllTypes(): Promise<string[]> {
  await requireAdmin()
  return products.listProductTypes()
}

export async function getAllTags(): Promise<string[]> {
  await requireAdmin()
  return (await products.listTagCounts()).map(t => t.tag)
}

const productsWithTag = (tag: string) =>
  products.listAdminProducts('EXISTS (SELECT 1 FROM json_each(p.tags) WHERE value = ?)', [tag])

export async function renameTag(oldTag: string, newTag: string) {
  await requireAdmin()
  const trimmed = newTag.trim()
  if (!trimmed || trimmed === oldTag) return
  await products.changeTags(await productsWithTag(oldTag), tags => tags.map(t => t === oldTag ? trimmed : t))
  revalidatePath('/admin/tags')
  revalidatePath('/admin/products')
  revalidateStorefront()
}

export async function deleteTag(tag: string) {
  await requireAdmin()
  await products.changeTags(await productsWithTag(tag), tags => tags.filter(t => t !== tag))
  revalidatePath('/admin/tags')
  revalidatePath('/admin/products')
  revalidateStorefront()
}

// ---- Inventory ----

/** Put a cancelled or returned order's items back in stock. Only works once per order. */
export async function returnOrderToStock(orderId: string) {
  await requireAdmin()
  await stock.returnOrderToStock(orderId)
  after(async () => {
    const items = await orders.listOrderItems(orderId)
    await sendStockToEtsy({ variantIds: items.flatMap(i => i.variant_id ?? []) })
  })
  revalidatePath('/admin/inventory')
  revalidateStorefront()
}

export async function bulkUpdateInventory(updates: Array<{ id: string; inventory_quantity: number }>) {
  await requireAdmin()
  await batch(updates.map(({ id, inventory_quantity }) =>
    updateStatement('product_variants', { inventory_quantity, updated_at: nowIso() }, 'id = ?', [id])
  ))
  after(() => sendStockToEtsy({ variantIds: updates.map(u => u.id) }))
  revalidatePath('/admin/inventory')
  revalidateStorefront()
}

// ---- Discounts ----

export async function createDiscountCode(data: {
  code: string
  type: 'percentage' | 'fixed'
  value: number
  min_order_amount?: number | null
  usage_limit?: number | null
  expires_at?: string | null
  first_time_only?: boolean
}) {
  await requireAdmin()
  const code = data.code.trim().toUpperCase()

  // Create Stripe Coupon (underlying discount definition, no usage limit here)
  const stripeCoupon = await getStripe().coupons.create(
    data.type === 'percentage'
      ? { percent_off: data.value, duration: 'once', name: code }
      : { amount_off: Math.round(data.value * 100), currency: 'usd', duration: 'once', name: code }
  )

  // Create a Stripe Promotion Code on top of the coupon; this is the customer-facing
  // code that Stripe tracks per-customer redemptions on.
  const stripePromoCode = await getStripe().promotionCodes.create({
    promotion: { type: 'coupon', coupon: stripeCoupon.id },
    code,
    ...(data.usage_limit ? { max_redemptions: data.usage_limit } : {}),
    ...(data.expires_at ? { expires_at: Math.floor(new Date(data.expires_at).getTime() / 1000) } : {}),
    ...(data.first_time_only ? { restrictions: { first_time_transaction: true } } : {}),
  })

  try {
    await addDiscountCode({
      code,
      type: data.type,
      value: data.value,
      min_order_amount: data.min_order_amount ?? null,
      usage_limit: data.usage_limit ?? null,
      expires_at: data.expires_at ?? null,
      first_time_only: data.first_time_only ?? false,
      stripe_coupon_id: stripeCoupon.id,
      stripe_promotion_code_id: stripePromoCode.id,
    })
  } catch (err) {
    // Clean up Stripe objects if saving fails
    await getStripe().promotionCodes.update(stripePromoCode.id, { active: false }).catch(() => {})
    await getStripe().coupons.del(stripeCoupon.id).catch(() => {})
    throw err
  }

  revalidatePath('/admin/discounts')
}

export async function toggleDiscountActive(id: string, active: boolean) {
  await requireAdmin()
  await updateRows('discount_codes', { active }, 'id = ?', [id])
  revalidatePath('/admin/discounts')
}

export async function deleteDiscountCode(id: string) {
  await requireAdmin()
  const data = await getDiscountCode(id)

  // Delete from Stripe: deactivate the promo code first, then delete the coupon
  if (data?.stripe_promotion_code_id) {
    await getStripe().promotionCodes.update(data.stripe_promotion_code_id, { active: false }).catch(() => {})
  }
  if (data?.stripe_coupon_id) {
    await getStripe().coupons.del(data.stripe_coupon_id).catch(() => {})
  }

  await run(`DELETE FROM discount_codes WHERE id = ?`, [id])
  revalidatePath('/admin/discounts')
}

// ---- Discount Rules (automatic volume deals) ----

export async function createDiscountRule(data: {
  name: string
  description?: string | null
  type: 'bundle_price' | 'nth_free' | 'percent_off'
  applies_to_tag?: string | null
  bundle_qty?: number | null
  bundle_price?: number | null
  buy_qty?: number | null
  get_qty?: number | null
  percent_off?: number | null
}) {
  await requireAdmin()
  await insertRow('discount_rules', { id: crypto.randomUUID(), ...data })
  revalidatePath('/admin/discounts')
}

export async function toggleDiscountRule(id: string, active: boolean) {
  await requireAdmin()
  await updateRows('discount_rules', { active }, 'id = ?', [id])
  revalidatePath('/admin/discounts')
}

export async function deleteDiscountRule(id: string) {
  await requireAdmin()
  await run(`DELETE FROM discount_rules WHERE id = ?`, [id])
  revalidatePath('/admin/discounts')
}

export async function upsertCollection(data: {
  id?: string
  name: string
  slug: string
  tags: string[]
  thumbnail_url: string | null
  sort_order: number
  title_uppercase?: boolean
  hidden?: boolean
  description?: string | null
}) {
  await requireAdmin()
  const { id = crypto.randomUUID(), ...fields } = data
  if (data.id) await updateRows('collections', fields, 'id = ?', [id])
  else await insertRow('collections', { id, ...fields })
  revalidatePath('/admin/collections')
  revalidateStorefront()
  return (await listCollections({ includeHidden: true })).find(c => c.id === id)!
}

export async function deleteCollection(id: string) {
  await requireAdmin()
  await run(`DELETE FROM collections WHERE id = ?`, [id])
  revalidatePath('/admin/collections')
  revalidateStorefront()
}

/** Only what the collection editor shows. */
const forPicker = ({ id, title, handle, tags, product_images }: AdminProduct) => ({
  id, title, handle, tags,
  product_images: product_images.map(({ id, url, position }) => ({ id, url, position })),
})

export async function searchProductsWithImages(query: string) {
  await requireAdmin()
  const found = await products.listAdminProducts(`p.title LIKE ? ESCAPE '\\'`, [contains(query)], 'p.title COLLATE NOCASE LIMIT 24')
  return found.map(forPicker)
}

export async function getProductsInCollection(tags: string[]) {
  await requireAdmin()
  const found = await products.listAdminProducts(
    'EXISTS (SELECT 1 FROM json_each(p.tags) t WHERE t.value IN (SELECT value FROM json_each(?)))', [JSON.stringify(tags)]
  )
  return found.map(forPicker)
}

export async function updateCollectionSortOrders(items: { id: string; sort_order: number }[]) {
  await requireAdmin()
  await batch(items.map(({ id, sort_order }) => updateStatement('collections', { sort_order }, 'id = ?', [id])))
  revalidatePath('/admin/collections')
  revalidateStorefront()
}
