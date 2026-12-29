// Saves a marketplace listing as a new product here (server only). Used by the Etsy and Faire admin pages.

import { createAdminClient } from './supabase/server'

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
  photos: { url: string; alt_text?: string | null; saved?: Record<string, unknown> }[]
}

/** Copy photos into our own storage, since the site can only show images from there. Returns how many failed. */
async function copyPhotos(productId: string, { title, source, photos }: NewProduct): Promise<number> {
  const db = createAdminClient()
  const copies = await Promise.allSettled(photos.map(async (photo, i) => {
    const resp = await fetch(photo.url)
    if (!resp.ok) throw new Error(`Photo download failed (${resp.status})`)
    const file = await resp.blob()
    const path = `products/${productId}/${source}-${i + 1}.${file.type.split('/')[1] || 'jpg'}`
    const { error } = await db.storage.from('product-images').upload(path, file, {
      contentType: file.type,
      cacheControl: '31536000',
    })
    if (error) throw new Error(error.message)
    return {
      product_id: productId,
      url: db.storage.from('product-images').getPublicUrl(path).data.publicUrl,
      position: i + 1,
      alt_text: photo.alt_text || title,
      ...photo.saved,
    }
  }))

  const rows = copies.flatMap(copy => (copy.status === 'fulfilled' ? [copy.value] : []))
  if (rows.length > 0) {
    const { error } = await db.from('product_images').insert(rows)
    if (error) return photos.length
  }
  return photos.length - rows.length
}

/** Create the product with its variants and photos. It starts hidden so it can be checked first. */
export async function importProduct(source: NewProduct): Promise<{ ok: true; warning?: string } | { ok: false; error: string }> {
  const db = createAdminClient()
  const { title, description, link, variants } = source

  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 80).replace(/^-|-$/g, '')
  const { data: sameHandle } = await db.from('products').select('id').eq('handle', slug).limit(1)
  const handle = !slug || sameHandle?.length ? `${slug || source.source}-${source.sourceId}` : slug

  const { data: product, error } = await db
    .from('products')
    .insert({ handle, title, description, hidden: true, ...link })
    .select('id')
    .single()
  if (error) return { ok: false, error: error.message }

  const { error: variantError } = await db.from('product_variants').insert(variants.map(v => ({ ...v, product_id: product.id })))
  if (variantError) {
    // Without variants the product can't be sold, so don't leave half of it behind
    await db.from('products').delete().eq('id', product.id)
    return { ok: false, error: variantError.message }
  }

  const failed = await copyPhotos(product.id, source)
  return { ok: true, warning: failed ? `${failed} photo(s) could not be copied` : undefined }
}
