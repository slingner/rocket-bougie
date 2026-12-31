// Saves a marketplace listing as a new product here (server only). Used by the Etsy and Faire admin pages.

import { savePhoto } from './photo-storage'
import { isHandleTaken } from './db/admin-products'
import { batch, insertStatement } from './db/client'

interface NewVariant {
  sku?: string | null
  option1_name: string
  option1_value: string
  option2_name?: string | null
  option2_value?: string | null
  option3_name?: string | null
  option3_value?: string | null
  price: number
  wholesale_price?: number | null
  retail_price?: number | null
  inventory_quantity?: number
  inventory_policy?: string
}

interface NewProduct {
  title: string
  description: string
  /** The column that links it to where it came from. */
  link: { etsy_listing_id: string } | { faire_product_id: string }
  /** Used to name the photo files, and for the page address if the title is already taken. */
  source: 'etsy' | 'faire'
  sourceId: string
  variants: NewVariant[]
  /** In order. `saved` is anything extra to store with a photo. */
  photos: { url: string; alt_text?: string | null; saved?: { synced_to_faire?: boolean; faire_image_id?: string; etsy_image_id?: string } }[]
}

/** Copy photos into our own storage, since the site can only show images from there. Returns how many failed. */
async function copyPhotos(productId: string, { title, source, photos }: NewProduct): Promise<number> {
  const copies = await Promise.allSettled(photos.map(async (photo, i) => {
    const resp = await fetch(photo.url)
    if (!resp.ok) throw new Error(`Photo download failed (${resp.status})`)
    const file = await resp.blob()
    const key = `product-images/products/${productId}/${source}-${i + 1}.${file.type.split('/')[1] || 'jpg'}`
    return {
      product_id: productId,
      url: await savePhoto(key, file),
      position: i + 1,
      alt_text: photo.alt_text || title,
      ...photo.saved,
    }
  }))

  const rows = copies.flatMap(copy => (copy.status === 'fulfilled' ? [copy.value] : []))
  await batch(rows.map(row => insertStatement('product_images', { id: crypto.randomUUID(), ...row })))
  return photos.length - rows.length
}

/** Create the product with its variants and photos. It starts hidden so it can be checked first. */
export async function importProduct(source: NewProduct): Promise<{ ok: true; warning?: string } | { ok: false; error: string }> {
  const { title, description, link, variants } = source

  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 80).replace(/^-|-$/g, '')
  const handle = !slug || await isHandleTaken(slug) ? `${slug || source.source}-${source.sourceId}` : slug

  const id = crypto.randomUUID()
  try {
    await batch([
      insertStatement('products', { id, handle, title, description, hidden: true, ...link }),
      ...variants.map(v => insertStatement('product_variants', { id: crypto.randomUUID(), product_id: id, ...v })),
    ])
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not save the product' }
  }

  const failed = await copyPhotos(id, source)
  return { ok: true, warning: failed ? `${failed} photo(s) could not be copied` : undefined }
}
