// Compares this site with Faire, and sends photos there (server only). Nothing on Faire is ever deleted.
// Stock is left alone on purpose, so stores can order more than what's counted here.

import { findVariant } from './etsy-utils'
import type { SiteVariant } from './etsy-utils'
import { SITE_VARIANT_COLUMNS } from './etsy-stock'
import { allFaireImages, getFaireProduct, updateFaireProduct } from './faire'
import type { FaireImage, FaireProduct, FaireVariant } from './faire'
import { sizedImage } from './image-url'
import { pairSamePhotos } from './photo-match'
import { createAdminClient } from './supabase/server'

export type PricedVariant = SiteVariant & {
  compare_at_price: number | null
  wholesale_price: number | null
  retail_price: number | null
}

export const FAIRE_VARIANT_COLUMNS = `${SITE_VARIANT_COLUMNS}, compare_at_price, wholesale_price, retail_price` as const

const messageFrom = (err: unknown) => (err instanceof Error ? err.message : 'Unknown error')

// ---- Variants ----------------------------------------------------

export const liveVariants = (product: FaireProduct) => product.variants.filter(v => v.lifecycle_state !== 'DELETED')

/** The US prices in dollars, or null for one that isn't set. */
export function usPrice(variant: FaireVariant): { wholesale: number | null; retail: number | null } {
  const usa = variant.prices?.find(p => p.geo_constraint.country === 'USA')
  const dollars = (money?: { amount_minor: number }) => (money?.amount_minor ? money.amount_minor / 100 : null)
  return { wholesale: dollars(usa?.wholesale_price), retail: dollars(usa?.retail_price) }
}

/** The retail price to suggest to stores. A sale here doesn't lower it. */
export function retailPrice(v: Pick<PricedVariant, 'price' | 'compare_at_price' | 'retail_price'>): number {
  return Number(v.retail_price) || Math.max(Number(v.price), Number(v.compare_at_price ?? 0))
}

/** Pair Faire's variants with ours, by options and then SKU. Any that aren't a clear one-to-one match are left out. */
export function matchFaireVariants<V extends SiteVariant>(variants: V[], faireVariants: FaireVariant[]) {
  const pairs = faireVariants.flatMap(faireVariant => {
    const variant = findVariant(variants, {
      sku: faireVariant.sku ?? null,
      property_values: (faireVariant.options ?? []).map(o => ({ values: [o.value] })),
    }) as V | undefined
    return variant ? [{ variant, faireVariant }] : []
  })
  return pairs.filter(({ variant }) => pairs.filter(p => p.variant === variant).length === 1)
}

// ---- Photos ------------------------------------------------------

export interface SiteImage { id: string; url: string; position: number; synced_to_faire: boolean | null; faire_image_id: string | null }
interface LinkedProduct { id: string; title: string; faire_product_id: string; product_images: SiteImage[] }

async function getProducts(ids: string[]): Promise<LinkedProduct[]> {
  const { data, error } = await createAdminClient()
    .from('products')
    .select('id, title, faire_product_id, product_images!product_images_product_id_fkey ( id, url, position, synced_to_faire, faire_image_id )')
    .in('id', ids)
    .not('faire_product_id', 'is', null)
    .order('title')
  if (error) throw new Error(error.message)
  return (data as unknown as LinkedProduct[]).map(product => ({
    ...product,
    product_images: [...product.product_images].sort((a, b) => a.position - b.position),
  }))
}

async function savePair(image: SiteImage, faire_image_id: string | null) {
  const synced_to_faire = !!faire_image_id
  if (image.faire_image_id === faire_image_id && image.synced_to_faire === synced_to_faire) return
  const { error } = await createAdminClient().from('product_images').update({ synced_to_faire, faire_image_id }).eq('id', image.id)
  if (error) throw new Error(error.message)
}

/** The photos on each side that aren't known to be on the other. */
export function unpairedPhotos(siteImages: SiteImage[], faireImages: FaireImage[]) {
  const onFaire = new Set(faireImages.map(i => i.id))
  const known = new Set(siteImages.map(i => i.faire_image_id))
  return {
    here: siteImages.filter(i => !i.faire_image_id || !onFaire.has(i.faire_image_id)),
    there: faireImages.filter(i => !known.has(i.id)),
  }
}

/** Remember which photos are the same on both sides, and return the ones that are missing from Faire. */
async function findMissing(product: LinkedProduct, faireImages: FaireImage[]): Promise<SiteImage[]> {
  const { here, there } = unpairedPhotos(product.product_images, faireImages)

  // Faire remembers where a photo we sent came from, so most don't need downloading to compare
  const pairedWith = new Map<SiteImage, FaireImage>()
  for (const image of here) {
    const sent = there.find(i => i.original_url === image.url)
    if (sent) pairedWith.set(image, sent)
  }
  const used = new Set(pairedWith.values())
  const hereLeft = here.filter(i => !pairedWith.has(i))
  const thereLeft = there.filter(i => !used.has(i))
  if (hereLeft.length && thereLeft.length) {
    const pairs = await pairSamePhotos(
      hereLeft, image => sizedImage(image.url, 256, process.env.NEXT_PUBLIC_SITE_URL),
      thereLeft, image => image.url,
    )
    for (const [image, same] of pairs) pairedWith.set(image, same)
  }

  for (const image of here) await savePair(image, pairedWith.get(image)?.id ?? null)
  return here.filter(image => !pairedWith.has(image))
}

export interface FairePhotoPreview {
  id: string
  title: string
  toFaire: string[]
  problem: string | null
}

/** Which photos would be sent to Faire. */
export async function previewPhotos(productIds: string[]): Promise<FairePhotoPreview[]> {
  return Promise.all((await getProducts(productIds)).map(async product => {
    const { id, title } = product
    try {
      const missing = await findMissing(product, allFaireImages(await getFaireProduct(product.faire_product_id)))
      return { id, title, toFaire: missing.map(image => sizedImage(image.url, 128)), problem: null }
    } catch (err) {
      return { id, title, toFaire: [], problem: messageFrom(err) }
    }
  }))
}

/** Add a product's missing photos after the ones already on Faire, one at a time so each one's Faire ID is known. */
export async function sendPhotos(productId: string) {
  const [product] = await getProducts([productId])
  if (!product) throw new Error('This product is not linked to Faire')
  const faireProduct = await getFaireProduct(product.faire_product_id)
  let { images } = faireProduct
  for (const image of await findMissing(product, allFaireImages(faireProduct))) {
    const before = new Set(images.map(i => i.id))
    const updated = await updateFaireProduct(product.faire_product_id, {
      images: [...images.map(({ id, url, sequence }) => ({ id, url, sequence })), { url: image.url }],
    })
    images = updated.images
    const added = images.find(i => !before.has(i.id))
    if (!added) throw new Error('Faire didn’t add the photo')
    await savePair(image, added.id)
  }
}
