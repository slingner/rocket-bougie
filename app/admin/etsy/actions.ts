'use server'

import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { requireAdmin } from '@/lib/admin-auth'
import { createAdminClient } from '@/lib/supabase/server'
import {
  createDraftListing, getListing, getListingInventory, getProcessingProfiles, getReturnPolicies, getShippingProfiles,
  getShopSections, updateListing, updateListingInventory, uploadListingImages,
  uploadListingVideo, MAX_IMAGES,
} from '@/lib/etsy'
import {
  buildEtsyInventory, cleanEtsyTitle, etsyDescriptionToHtml, etsyPriceToDecimal, inventoryWithSitePrices, matchVariants,
} from '@/lib/etsy-utils'
import type { EtsyListing, EtsyProcessingProfile, EtsyReturnPolicy, EtsyShippingProfile, SiteVariant } from '@/lib/etsy-utils'
import {
  previewStock, sendStockToEtsy, startStockSync, stopStockSync, syncStock, SITE_VARIANT_COLUMNS,
} from '@/lib/etsy-stock'
import type { StockPreview } from '@/lib/etsy-stock'
import { previewPhotos, setPhotoSync, syncPhotos } from '@/lib/etsy-photos'
import type { PhotoPreview } from '@/lib/etsy-photos'
import { generateEtsyTagsAndMaterials } from '@/lib/etsy-seo'
import { decodeEntities, stripHtml } from '@/lib/formatting'
import { revalidateStorefront } from '@/lib/revalidate'

/** `warning` means the main step worked but something smaller didn't. */
type Result<T = object> = ({ ok: true; warning?: string } & T) | { ok: false; error: string }

/** The parts of a listing that can be copied between this site and Etsy. */
export type SyncField = 'title' | 'description' | 'prices'

// Etsy category for each product type (checked against the live API, 2026-03-25)
const TAXONOMY_BY_TYPE: Record<string, number> = {
  'Print':         119,  // Art & Collectibles > Prints
  'Mini Print':    119,
  'Sticker':       1326, // Paper & Party Supplies > Paper > Stickers, Labels & Tags > Stickers
  'Sticker Pack':  1326,
  'Greeting Card': 1261, // Paper & Party Supplies > Paper > Greeting Cards
}

// The Etsy shop section for each product type, by its name in Etsy's Shop Manager
const SECTION_BY_TYPE: Record<string, string> = {
  'Print':         'Prints',
  'Mini Print':    'Mini Prints',
  'Sticker':       'Stickers',
  'Sticker Pack':  'Stickers',
  'Greeting Card': 'Greeting Cards',
}

const messageFrom = (err: unknown) => (err instanceof Error ? err.message : 'Unknown error')

async function getLinkedProduct(productId: string) {
  const { data, error } = await createAdminClient()
    .from('products')
    .select(`id, title, description, etsy_listing_id, product_variants ( ${SITE_VARIANT_COLUMNS} )`)
    .eq('id', productId)
    .single()
  if (error) throw new Error('Product not found')
  if (!data.etsy_listing_id) throw new Error('This product is not linked to an Etsy listing')
  return { ...data, listingId: data.etsy_listing_id as string, variants: data.product_variants as SiteVariant[] }
}

/** Copy a listing's photos into our own storage, since the site can only show images from there. */
async function copyImages(productId: string, listing: EtsyListing): Promise<number> {
  const db = createAdminClient()
  const images = [...(listing.images ?? [])].sort((a, b) => a.rank - b.rank)

  const copies = await Promise.allSettled(images.map(async (image, i) => {
    const resp = await fetch(image.url_fullxfull)
    if (!resp.ok) throw new Error(`Photo download failed (${resp.status})`)
    const file = await resp.blob()
    const path = `products/${productId}/etsy-${i + 1}.${file.type.split('/')[1] || 'jpg'}`
    const { error } = await db.storage.from('product-images').upload(path, file, {
      contentType: file.type,
      cacheControl: '31536000',
    })
    if (error) throw new Error(error.message)
    return {
      product_id: productId,
      url: db.storage.from('product-images').getPublicUrl(path).data.publicUrl,
      position: i + 1,
      alt_text: image.alt_text || decodeEntities(listing.title),
    }
  }))

  const rows = copies.flatMap(copy => (copy.status === 'fulfilled' ? [copy.value] : []))
  if (rows.length > 0) {
    const { error } = await db.from('product_images').insert(rows)
    if (error) return images.length
  }
  return images.length - rows.length
}

/** Import an Etsy listing as a new product. It starts hidden so it can be checked first. */
export async function importEtsyListing(listingId: string): Promise<Result> {
  await requireAdmin()
  try {
    const db = createAdminClient()
    const { data: existing } = await db.from('products').select('id').eq('etsy_listing_id', listingId).limit(1)
    if (existing?.length) return { ok: false, error: 'This listing is already imported' }

    const [listing, inventory] = await Promise.all([getListing(listingId), getListingInventory(listingId)])
    const title = decodeEntities(listing.title)

    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 80).replace(/^-|-$/g, '')
    const { data: sameHandle } = await db.from('products').select('id').eq('handle', slug).limit(1)
    const handle = !slug || sameHandle?.length ? `${slug || 'etsy'}-${listingId}` : slug

    const { data: product, error: productError } = await db
      .from('products')
      .insert({
        handle,
        title,
        description: etsyDescriptionToHtml(listing.description),
        hidden: true,
        etsy_listing_id: listingId,
      })
      .select('id')
      .single()
    if (productError) return { ok: false, error: productError.message }

    const rows = (inventory?.products ?? []).map(({ sku, property_values, offerings }) => {
      const options = property_values.map(p => [decodeEntities(p.property_name), decodeEntities(p.values.join(', '))])
      const [option1 = ['Title', 'Default Title'], option2 = [null, null], option3 = [null, null]] = options
      const offering = offerings[0]
      return {
        product_id: product.id,
        sku: sku || null,
        option1_name: option1[0], option1_value: option1[1],
        option2_name: option2[0], option2_value: option2[1],
        option3_name: option3[0], option3_value: option3[1],
        price: etsyPriceToDecimal(offering?.price ?? listing.price),
        inventory_quantity: offering?.is_enabled ? offering.quantity : 0,
        inventory_policy: 'deny',
      }
    })
    const { error: variantError } = await db.from('product_variants').insert(rows.length > 0 ? rows : {
      product_id: product.id,
      option1_name: 'Title',
      option1_value: 'Default Title',
      price: etsyPriceToDecimal(listing.price),
    })
    if (variantError) {
      // Without variants the product can't be sold, so don't leave half of it behind
      await db.from('products').delete().eq('id', product.id)
      return { ok: false, error: variantError.message }
    }

    const failedImages = await copyImages(product.id, listing)
    revalidatePath('/admin/products')
    revalidatePath('/admin/etsy')
    return { ok: true, warning: failedImages ? `${failedImages} photo(s) could not be copied` : undefined }
  } catch (err) {
    return { ok: false, error: messageFrom(err) }
  }
}

/** Link a product on this site to a listing that already exists on Etsy. */
export async function linkProductToEtsyListing(productId: string, listingId: string): Promise<Result> {
  await requireAdmin()
  const db = createAdminClient()
  const { data: existing } = await db.from('products').select('title').eq('etsy_listing_id', listingId).neq('id', productId).limit(1)
  if (existing?.length) return { ok: false, error: `Already linked to ${existing[0].title}` }

  const { error } = await db.from('products').update({ etsy_listing_id: listingId }).eq('id', productId)
  if (error) return { ok: false, error: error.message }
  after(() => sendStockToEtsy({ productIds: [productId] }))
  revalidatePath('/admin/etsy')
  revalidatePath(`/admin/products/${productId}`)
  return { ok: true }
}

/**
 * Copy the chosen parts of a product to its Etsy listing. Tags stay as they are on Etsy:
 * ours sort products into collections, and Etsy's are search phrases for shoppers.
 */
export async function syncProductToEtsy(productId: string, fields: SyncField[]): Promise<Result> {
  await requireAdmin()
  try {
    const { title, description, listingId, variants } = await getLinkedProduct(productId)
    const copyText = fields.includes('title') || fields.includes('description')
    if (copyText) {
      await updateListing(listingId, {
        title: fields.includes('title') ? cleanEtsyTitle(title) : undefined,
        description: fields.includes('description') ? stripHtml(description ?? '') : undefined,
      })
    }

    if (fields.includes('prices')) {
      try {
        const inventory = await getListingInventory(listingId)
        if (!inventory?.products.length) throw new Error('Etsy has no inventory for this listing')
        const update = inventoryWithSitePrices(inventory, variants)
        if (update) await updateListingInventory(listingId, update)
      } catch (err) {
        if (!copyText) throw err
        return { ok: true, warning: `The text was updated, but not the prices: ${messageFrom(err)}` }
      }
    }
    return { ok: true }
  } catch (err) {
    return { ok: false, error: messageFrom(err) }
  }
}

/** Replace the chosen parts of a product with the ones on Etsy. */
export async function pullFromEtsy(productId: string, fields: SyncField[]): Promise<Result> {
  await requireAdmin()
  try {
    const { listingId, variants } = await getLinkedProduct(productId)
    const [listing, inventory] = await Promise.all([
      getListing(listingId),
      fields.includes('prices') ? getListingInventory(listingId) : null,
    ])
    const db = createAdminClient()
    const updated_at = new Date().toISOString()

    const { error } = await db.from('products').update({
      ...(fields.includes('title') && { title: decodeEntities(listing.title) }),
      ...(fields.includes('description') && { description: etsyDescriptionToHtml(listing.description) }),
      updated_at,
    }).eq('id', productId)
    if (error) return { ok: false, error: error.message }

    let missed = 0
    if (fields.includes('prices')) {
      const matches = matchVariants(variants, inventory ?? { products: [] })
      const results = await Promise.all(matches.flatMap(({ variant, product }) => {
        const offering = product?.offerings[0]
        if (!offering) return []
        const price = etsyPriceToDecimal(offering.price)
        if (price === Number(variant.price)) return []
        return [db.from('product_variants').update({ price, updated_at }).eq('id', variant.id)]
      }))
      missed = matches.filter(m => !m.product).length + results.filter(r => r.error).length
    }

    revalidatePath('/admin/etsy')
    revalidatePath(`/admin/products/${productId}`)
    revalidateStorefront()
    return { ok: true, warning: missed ? `${missed} variant price(s) could not be matched to Etsy, so they weren't changed` : undefined }
  } catch (err) {
    return { ok: false, error: messageFrom(err) }
  }
}

/** The shop's own settings to choose from when creating a listing. */
export async function getEtsyPublishOptions(): Promise<Result<{
  shippingProfiles: EtsyShippingProfile[]
  returnPolicies: EtsyReturnPolicy[]
  processingProfiles: EtsyProcessingProfile[]
}>> {
  await requireAdmin()
  try {
    const [shippingProfiles, returnPolicies, processingProfiles] = await Promise.all([
      getShippingProfiles(), getReturnPolicies(), getProcessingProfiles(),
    ])
    return { ok: true, shippingProfiles, returnPolicies, processingProfiles }
  } catch (err) {
    return { ok: false, error: messageFrom(err) }
  }
}

/** Create a draft Etsy listing from a product. It isn't public until it's published on Etsy. */
export async function publishProductToEtsy(productId: string, opts: {
  shipping_profile_id: number
  readiness_state_id: number
  return_policy_id?: number
  when_made: string
}): Promise<Result<{ listing_id: number }>> {
  await requireAdmin()
  try {
    const db = createAdminClient()
    const { data: product, error } = await db
      .from('products')
      .select(`
        title, description, product_type, tags, video_url, etsy_listing_id,
        product_variants ( ${SITE_VARIANT_COLUMNS} ),
        product_images!product_images_product_id_fkey ( url, alt_text, position )
      `)
      .eq('id', productId)
      .single()
    if (error) return { ok: false, error: 'Product not found' }
    if (product.etsy_listing_id) return { ok: false, error: 'Already linked to an Etsy listing' }

    const taxonomy_id = TAXONOMY_BY_TYPE[product.product_type ?? '']
    if (!taxonomy_id) {
      return { ok: false, error: `No Etsy category is set up for the product type "${product.product_type || 'none'}"` }
    }

    // Check everything we can before creating anything on Etsy
    const variants = product.product_variants as SiteVariant[]
    if (variants.length === 0) return { ok: false, error: 'This product has no price' }
    const inventory = buildEtsyInventory(variants, opts.readiness_state_id)
    const forSale = inventory.products.map(p => p.offerings[0]).filter(o => o.is_enabled)
    if (forSale.length === 0) return { ok: false, error: 'This product is sold out' }
    if (forSale.some(o => !(o.price > 0))) return { ok: false, error: 'Every variant needs a price' }

    const description = stripHtml(product.description ?? '')
    if (!description) return { ok: false, error: 'Etsy needs a description' }

    const { tags, materials } = await generateEtsyTagsAndMaterials(
      product.title, product.product_type ?? '', product.tags ?? [], description,
    )

    // A draft without a section is still useful, so a problem here is only a warning
    const warnings: string[] = []
    const sectionName = SECTION_BY_TYPE[product.product_type ?? '']
    let shop_section_id: number | undefined
    try {
      const sections = await getShopSections()
      shop_section_id = sections.find(s =>
        decodeEntities(s.title).trim().toLowerCase() === sectionName.toLowerCase())?.shop_section_id
      if (!shop_section_id) warnings.push(`your Etsy shop has no section called "${sectionName}"`)
    } catch (err) {
      console.error('[etsy] sections failed:', err)
      warnings.push(`the shop section was not set (${messageFrom(err)})`)
    }

    const { listing_id } = await createDraftListing({
      title: cleanEtsyTitle(product.title),
      description,
      price: Math.min(...forSale.map(o => o.price)),
      quantity: Math.min(forSale.reduce((sum, o) => sum + o.quantity, 0), 999),
      taxonomy_id,
      when_made: opts.when_made,
      shipping_profile_id: opts.shipping_profile_id,
      readiness_state_id: opts.readiness_state_id,
      return_policy_id: opts.return_policy_id,
      shop_section_id,
      tags,
      materials,
    })

    // Save the link right away, so trying again after a problem below can't make a second draft
    const { error: linkError } = await db.from('products').update({ etsy_listing_id: String(listing_id) }).eq('id', productId)
    if (linkError) warnings.push(`the link could not be saved here (${linkError.message})`)

    try {
      await updateListingInventory(String(listing_id), inventory)
    } catch (err) {
      console.error('[etsy] inventory failed:', err)
      warnings.push(`the options and stock were not added (${messageFrom(err)})`)
    }

    const images = [...product.product_images].sort((a, b) => a.position - b.position)
    const { failed, firstError } = await uploadListingImages(
      listing_id,
      images.map(image => ({ url: image.url, altText: image.alt_text || product.title })),
    )
    if (failed) warnings.push(`${failed} photo(s) did not upload (${firstError})`)
    if (images.length > MAX_IMAGES) warnings.push(`only the first ${MAX_IMAGES} photos were sent`)

    if (product.video_url) {
      try {
        await uploadListingVideo(String(listing_id), product.video_url)
      } catch (err) {
        console.error('[etsy] video failed:', err)
        warnings.push(`the video did not upload (${messageFrom(err)})`)
      }
    }

    revalidatePath(`/admin/products/${productId}`)
    return { ok: true, listing_id, warning: warnings.length ? `Draft created, but ${warnings.join(', and ')}.` : undefined }
  } catch (err) {
    return { ok: false, error: messageFrom(err) }
  }
}

/** Remove the link on this site. The listing on Etsy isn't touched. */
export async function unlinkEtsyListing(productId: string): Promise<Result> {
  await requireAdmin()
  const { error } = await createAdminClient().from('products').update({
    etsy_listing_id: null, etsy_stock_problem: null, etsy_photo_problem: null, etsy_paused: false,
  }).eq('id', productId)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/admin/etsy')
  revalidatePath(`/admin/products/${productId}`)
  return { ok: true }
}

// ---- Stock sync --------------------------------------------------

/** What turning on stock sync would change on Etsy. Nothing is sent. */
export async function previewEtsyStock(): Promise<Result<{ listings: StockPreview[] }>> {
  await requireAdmin()
  try {
    return { ok: true, listings: await previewStock() }
  } catch (err) {
    return { ok: false, error: messageFrom(err) }
  }
}

/** Start counting Etsy orders from now on, and send the site's counts to every linked listing. */
export async function turnOnEtsyStock(): Promise<Result> {
  await requireAdmin()
  try {
    await startStockSync()
  } catch (err) {
    return { ok: false, error: messageFrom(err) }
  }
  return checkEtsyStock()
}

/** The daily check, on demand. */
export async function checkEtsyStock(): Promise<Result> {
  await requireAdmin()
  try {
    await syncStock()
    return { ok: true }
  } catch (err) {
    return { ok: false, error: messageFrom(err) }
  } finally {
    revalidatePath('/admin/etsy')
  }
}

export async function turnOffEtsyStock(): Promise<Result> {
  await requireAdmin()
  try {
    await stopStockSync()
  } catch (err) {
    return { ok: false, error: messageFrom(err) }
  }
  revalidatePath('/admin/etsy')
  return { ok: true }
}

// ---- Photo sync --------------------------------------------------

/** Which photos would be copied for these products. Nothing is copied. */
export async function previewEtsyPhotos(productIds: string[]): Promise<Result<{ listings: PhotoPreview[] }>> {
  await requireAdmin()
  try {
    return { ok: true, listings: await previewPhotos(productIds) }
  } catch (err) {
    return { ok: false, error: messageFrom(err) }
  }
}

/** Send Etsy the photos that these products' listings are missing. */
export async function copyEtsyPhotos(productIds: string[]): Promise<Result> {
  await requireAdmin()
  try {
    await syncPhotos(productIds)
    return { ok: true }
  } catch (err) {
    return { ok: false, error: messageFrom(err) }
  }
}

export async function setEtsyPhotoSync(on: boolean): Promise<Result> {
  await requireAdmin()
  try {
    await setPhotoSync(on)
    return { ok: true }
  } catch (err) {
    return { ok: false, error: messageFrom(err) }
  }
}
