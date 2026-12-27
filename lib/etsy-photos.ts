// Keeps photos the same here and on Etsy (server only). A photo that's only on one side is copied
// to the other. Nothing is ever deleted, and new ones go at the end so main photos stay first.

import sharp from 'sharp'
import {
  downloadPhoto, getActiveListings, getListing, getListingInventory, getVariationImages, setVariationImages,
  uploadListingImage, MAX_IMAGES,
} from './etsy'
import { findVariant } from './etsy-utils'
import type { EtsyInventory, EtsyListingImage, SiteVariant } from './etsy-utils'
import { SITE_VARIANT_COLUMNS } from './etsy-stock'
import { decodeEntities } from './formatting'
import { sizedImage } from './image-url'
import { revalidateStorefrontFromRoute } from './revalidate'
import { createAdminClient } from './supabase/server'

const PENDING = 'pending'
// Products handled at the same time, to stay under Etsy's per-second limit
const AT_ONCE = 3
// The daily check stops here, before the server's one minute limit, and carries on the next day
const TIME_LIMIT = 45_000

const messageFrom = (err: unknown) => (err instanceof Error ? err.message : 'Unknown error')

// ---- On or off ---------------------------------------------------

const SETTING = 'etsy_photo_sync'

export async function isPhotoSyncOn(): Promise<boolean> {
  const { data, error } = await createAdminClient().from('app_settings').select('key').eq('key', SETTING)
  if (error) throw new Error(`Could not read the photo sync setting: ${error.message}`)
  return data.length > 0
}

export async function setPhotoSync(on: boolean) {
  const settings = createAdminClient().from('app_settings')
  const { error } = on
    ? await settings.upsert({ key: SETTING, value: 'on', updated_at: new Date().toISOString() })
    : await settings.delete().eq('key', SETTING)
  if (error) throw new Error(`Could not save the photo sync setting: ${error.message}`)
}

// ---- Telling photos apart ----------------------------------------

interface Look { shape: number; pixels: Buffer }

/** A tiny version of a photo, which stays nearly the same when the photo is resized or saved again. */
async function lookOf(url: string): Promise<Look> {
  const photo = sharp(Buffer.from(await (await downloadPhoto(url)).arrayBuffer()))
  const { width, height } = await photo.metadata()
  const pixels = await photo.flatten({ background: '#fff' }).toColourspace('srgb')
    .resize(32, 32, { fit: 'fill' }).raw().toBuffer()
  return { shape: width / height, pixels }
}

// The average difference in brightness, from 0 to 255. Measured on all 229 photos on the site
// (Dec 2026): copies of one photo were at most 5 apart, and different photos of a product at least 16.
const SAME_PHOTO = 10

function difference(a: Look, b: Look): number {
  if (Math.abs(a.shape / b.shape - 1) > 0.05 || a.pixels.length !== b.pixels.length) return Infinity
  let total = 0
  for (let i = 0; i < a.pixels.length; i++) total += Math.abs(a.pixels[i] - b.pixels[i])
  return total / a.pixels.length
}

// ---- Working out what's missing ----------------------------------

interface SiteImage {
  id: string
  url: string
  position: number
  alt_text: string | null
  etsy_image_id: string | null
}

interface LinkedProduct {
  id: string
  title: string
  etsy_listing_id: string
  etsy_photo_problem: string | null
  product_images: SiteImage[]
  product_variants: (SiteVariant & { image_id: string | null })[]
}

async function getProducts(ids?: string[]): Promise<LinkedProduct[]> {
  let query = createAdminClient()
    .from('products')
    .select(`id, title, etsy_listing_id, etsy_photo_problem,
      product_images!product_images_product_id_fkey ( id, url, position, alt_text, etsy_image_id ),
      product_variants ( ${SITE_VARIANT_COLUMNS}, image_id )`)
    .not('etsy_listing_id', 'is', null)
    .order('title')
  if (ids) query = query.in('id', ids)
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return (data as unknown as LinkedProduct[]).map(product => ({
    ...product,
    product_images: [...product.product_images].sort((a, b) => a.position - b.position),
  }))
}

const etsyId = (image: EtsyListingImage) => String(image.listing_image_id)

/** The photos that aren't known to be on both sides. */
function unpaired(images: SiteImage[], etsyImages: EtsyListingImage[]) {
  const onEtsy = new Set(etsyImages.map(etsyId))
  const known = new Set(images.map(image => image.etsy_image_id))
  return {
    here: images.filter(image => !image.etsy_image_id || !onEtsy.has(image.etsy_image_id)),
    there: etsyImages.filter(image => !known.has(etsyId(image))),
  }
}

async function savePair(image: SiteImage, etsy_image_id: string | null) {
  const { error } = await createAdminClient().from('product_images').update({ etsy_image_id }).eq('id', image.id)
  if (error) throw new Error(error.message)
  image.etsy_image_id = etsy_image_id
}

/** Remember which photos are the same on both sides, and return the ones that are missing from one. */
async function findMissing(product: LinkedProduct, etsyImages: EtsyListingImage[]) {
  const { here, there } = unpaired(product.product_images, etsyImages)
  if (here.length && there.length) {
    // If a photo can't be read this stops, because guessing could copy one that's already there
    const [looksHere, looksThere] = await Promise.all([
      Promise.all(here.map(image => lookOf(sizedImage(image.url, 256, process.env.NEXT_PUBLIC_SITE_URL)))),
      Promise.all(there.map(image => lookOf(image.url_570xN))),
    ])
    const pairs = here
      .flatMap((image, i) => there.map((etsyImage, j) =>
        ({ image, etsyImage, difference: difference(looksHere[i], looksThere[j]) })))
      .filter(pair => pair.difference < SAME_PHOTO)
      .sort((a, b) => a.difference - b.difference)
    const used = new Set<SiteImage | EtsyListingImage>()
    for (const { image, etsyImage } of pairs) {
      if (used.has(image) || used.has(etsyImage)) continue
      used.add(image).add(etsyImage)
      await savePair(image, etsyId(etsyImage))
    }
  }
  const missing = unpaired(product.product_images, etsyImages)
  const room = Math.max(MAX_IMAGES - etsyImages.length, 0)
  return {
    toEtsy: missing.here.slice(0, room),
    noRoom: missing.here.length - Math.min(missing.here.length, room),
    toSite: missing.there,
  }
}

/** The listing's photos now, or null if it isn't live. Those are left until they are. */
async function getEtsyImages(product: LinkedProduct): Promise<EtsyListingImage[] | null> {
  const listing = await getListing(product.etsy_listing_id)
  if (listing.state !== 'active') return null
  if (!listing.images) throw new Error('Etsy did not send this listing\'s photos')
  return [...listing.images].sort((a, b) => a.rank - b.rank)
}

// ---- Copying -----------------------------------------------------

/** Send one photo to Etsy. Skips it if something else is already sending it. */
async function copyToEtsy(product: LinkedProduct, image: SiteImage, rank: number): Promise<boolean> {
  const before = image.etsy_image_id
  const images = createAdminClient().from('product_images')
  const claim = images.update({ etsy_image_id: PENDING }).eq('id', image.id)
  const { data, error } = await (before ? claim.eq('etsy_image_id', before) : claim.is('etsy_image_id', null)).select('id')
  if (error) throw new Error(error.message)
  if (!data.length) return false

  let id: string
  try {
    id = await uploadListingImage(product.etsy_listing_id, { url: image.url, altText: image.alt_text || product.title, rank })
  } catch (err) {
    await savePair(image, before)
    throw err
  }
  await savePair(image, id)
  return true
}

async function copyToSite(product: LinkedProduct, image: EtsyListingImage, position: number) {
  const db = createAdminClient()
  const file = await downloadPhoto(image.url_fullxfull)
  const path = `products/${product.id}/etsy-photo-${etsyId(image)}.${file.type.split('/')[1]}`
  const { error: uploadError } = await db.storage.from('product-images')
    .upload(path, file, { contentType: file.type, cacheControl: '31536000', upsert: true })
  if (uploadError) throw new Error(uploadError.message)

  const row = {
    product_id: product.id,
    url: db.storage.from('product-images').getPublicUrl(path).data.publicUrl,
    position,
    alt_text: image.alt_text ? decodeEntities(image.alt_text) : null,
    etsy_image_id: etsyId(image),
  }
  const { error } = await db.from('product_images').insert(row)
  // 23505 means another check copied this one a moment ago
  if (error && error.code !== '23505') throw new Error(error.message)
}

/** The photo for each choice of one option, like the framed photo for "Framed". */
function photosByOption(inventory: EtsyInventory, product: LinkedProduct) {
  const etsyIds = new Map(product.product_images.map(image => [image.id, Number(image.etsy_image_id)]))
  for (const [index, { property_id }] of (inventory.products[0]?.property_values ?? []).entries()) {
    const photos = new Map<number, number | null>()
    for (const option of inventory.products) {
      const value_id = option.property_values[index]?.value_ids[0]
      const variant = findVariant(product.product_variants, option) as LinkedProduct['product_variants'][number] | undefined
      if (!value_id || !variant) continue
      const image_id = etsyIds.get(variant.image_id ?? '') || null
      // A size that comes framed and unframed has two photos, so size isn't the option to use
      photos.set(value_id, photos.has(value_id) && photos.get(value_id) !== image_id ? null : image_id)
    }
    const all = [...photos].flatMap(([value_id, image_id]) => (image_id ? [{ property_id, value_id, image_id }] : []))
    if (all.length === photos.size && new Set(all.map(a => a.image_id)).size > 1) return all
  }
  return null
}

/** Whether its options have different photos here, like framed and unframed. */
const hasOptionPhotos = (product: LinkedProduct) =>
  new Set(product.product_variants.map(v => v.image_id).filter(Boolean)).size > 1

/** Show the right photo on Etsy when a shopper picks an option. Links that are already there are left alone. */
async function linkOptionPhotos(product: LinkedProduct) {
  if (!hasOptionPhotos(product) || (await getVariationImages(product.etsy_listing_id)).length) return
  const inventory = await getListingInventory(product.etsy_listing_id)
  const links = inventory && photosByOption(inventory, product)
  if (links) await setVariationImages(product.etsy_listing_id, links)
}

async function syncProduct(product: LinkedProduct) {
  const etsyImages = await getEtsyImages(product)
  if (!etsyImages) return
  const { toEtsy, toSite, noRoom } = await findMissing(product, etsyImages)

  let rank = etsyImages.length
  for (const image of toEtsy) {
    if (await copyToEtsy(product, image, rank + 1)) rank++
  }
  let position = Math.max(0, ...product.product_images.map(image => image.position))
  try {
    for (const image of toSite) await copyToSite(product, image, ++position)
  } finally {
    if (toSite.length) revalidateStorefrontFromRoute()
  }
  await linkOptionPhotos(product)
  if (noRoom) throw new Error(`${noRoom} photo${noRoom === 1 ? '' : 's'} didn't fit. Etsy allows ${MAX_IMAGES} on a listing.`)
}

async function syncProducts(products: LinkedProduct[], stopAt = Infinity) {
  for (let i = 0; i < products.length && Date.now() < stopAt; i += AT_ONCE) {
    await Promise.all(products.slice(i, i + AT_ONCE).map(async product => {
      let problem: string | null = null
      try {
        await syncProduct(product)
      } catch (err) {
        console.error(`[etsy] photos for ${product.title}:`, err)
        problem = messageFrom(err)
      }
      if (problem === product.etsy_photo_problem) return
      await createAdminClient().from('products').update({ etsy_photo_problem: problem }).eq('id', product.id)
    }))
  }
}

export async function syncPhotos(productIds: string[]) {
  if (await isPhotoSyncOn()) await syncProducts(await getProducts(productIds))
}

/** The daily check. Reads every listing's photos at once, then only opens the ones with something to do. */
export async function syncAllPhotos() {
  if (!await isPhotoSyncOn()) return
  const stopAt = Date.now() + TIME_LIMIT
  // Our photos first, so one that's sent to Etsy in between is found there
  const products = await getProducts()
  const listings = new Map((await getActiveListings()).map(l => [String(l.listing_id), l.images ?? []]))
  await syncProducts(products.filter(product => {
    const etsyImages = listings.get(product.etsy_listing_id)
    if (!etsyImages) return false
    const { here, there } = unpaired(product.product_images, etsyImages)
    // Options too, since the stock sync can add a framed one after its photo is already there
    return here.length || there.length || product.etsy_photo_problem || hasOptionPhotos(product)
  }), stopAt)
}

/** Send photos that were just added here. Run it with `after`. If it fails, the daily check sends them. */
export async function sendNewPhotos(productId: string) {
  try {
    if (!await isPhotoSyncOn()) return
    const [product] = await getProducts([productId])
    const etsyImages = product && await getEtsyImages(product)
    if (!etsyImages) return
    const { toEtsy } = await findMissing(product, etsyImages)
    let rank = etsyImages.length
    for (const image of toEtsy) {
      // Only brand new ones. Etsy can be slow to list a photo that was sent a moment ago
      if (!image.etsy_image_id && await copyToEtsy(product, image, rank + 1)) rank++
    }
  } catch (err) {
    console.error('[etsy] sending new photos failed:', err)
  }
}

// ---- For the admin page ------------------------------------------

export interface PhotoPreview {
  id: string
  title: string
  toEtsy: string[]
  toSite: string[]
  problem: string | null
}

/** Which photos would be copied each way. Nothing is copied. */
export async function previewPhotos(productIds: string[]): Promise<PhotoPreview[]> {
  return Promise.all((await getProducts(productIds)).map(async product => {
    const preview: PhotoPreview = { id: product.id, title: product.title, toEtsy: [], toSite: [], problem: null }
    try {
      const etsyImages = await getEtsyImages(product)
      if (!etsyImages) return preview
      const { toEtsy, toSite, noRoom } = await findMissing(product, etsyImages)
      return {
        ...preview,
        toEtsy: toEtsy.map(image => sizedImage(image.url, 128)),
        toSite: toSite.map(image => image.url_570xN),
        problem: noRoom ? `${noRoom} more won't fit, because Etsy allows ${MAX_IMAGES}` : null,
      }
    } catch (err) {
      return { ...preview, problem: messageFrom(err) }
    }
  }))
}
