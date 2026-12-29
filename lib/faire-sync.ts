// Compares this site with Faire, and sends stock and photos there (server only). Nothing on Faire is ever deleted.

import { findVariant } from './etsy-utils'
import type { SiteVariant } from './etsy-utils'
import { SITE_VARIANT_COLUMNS } from './etsy-stock'
import { getFaireProduct, getFaireStock, listFaireProducts, updateFaireProduct, updateFaireStock } from './faire'
import type { FaireImage, FaireProduct, FaireVariant } from './faire'
import { sizedImage } from './image-url'
import { pairSamePhotos } from './photo-match'
import { createAdminClient } from './supabase/server'

export type PricedVariant = SiteVariant & { wholesale_price: number | null; retail_price: number | null }

export const FAIRE_VARIANT_COLUMNS = `${SITE_VARIANT_COLUMNS}, wholesale_price, retail_price` as const

const messageFrom = (err: unknown) => (err instanceof Error ? err.message : 'Unknown error')

// ---- Variants ----------------------------------------------------

export const liveVariants = (product: FaireProduct) => product.variants.filter(v => v.lifecycle_state !== 'DELETED')

/** The US prices in dollars, or null for one that isn't set. */
export function usPrice(variant: FaireVariant): { wholesale: number | null; retail: number | null } {
  const usa = variant.prices?.find(p => p.geo_constraint.country === 'USA')
  const dollars = (money?: { amount_minor: number }) => (money?.amount_minor ? money.amount_minor / 100 : null)
  return { wholesale: dollars(usa?.wholesale_price), retail: dollars(usa?.retail_price) }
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

const faireOptionName = (variant: FaireVariant) =>
  variant.options?.map(o => o.value).join(' / ') || variant.sku || 'the product'

// ---- Stock -------------------------------------------------------

export interface FaireStockPreview {
  id: string
  title: string
  /** `from` is null when Faire isn't counting that option yet. */
  changes: { variantId: string; option: string; from: number | null; to: number }[]
  problem: string | null
}

/** Every linked product with a count that's different on Faire, or that couldn't be compared. */
export async function previewStock(): Promise<FaireStockPreview[]> {
  const [{ data, error }, faireProducts] = await Promise.all([
    createAdminClient()
      .from('products')
      .select(`id, title, faire_product_id, product_variants ( ${SITE_VARIANT_COLUMNS} )`)
      .not('faire_product_id', 'is', null)
      .order('title'),
    listFaireProducts(),
  ])
  if (error) throw new Error(error.message)

  const byId = new Map(faireProducts.map(p => [p.id, p]))
  const products = data.map(({ id, title, faire_product_id, product_variants }) => {
    const product = byId.get(faire_product_id)
    const onFaire = product ? liveVariants(product) : []
    const matches = matchFaireVariants(product_variants as SiteVariant[], onFaire)
    const unmatched = onFaire.filter(v => !matches.some(m => m.faireVariant === v))
    const problem = !product ? 'It wasn’t found on Faire. It may have been deleted there.'
      : unmatched.length ? `These Faire options don’t match one here: ${unmatched.map(faireOptionName).join('; ')}`
      : null
    // Backordered variants keep selling at zero here, so sending their count would stop them on Faire
    const counted = matches.filter(m => m.variant.inventory_policy !== 'continue' && m.variant.inventory_quantity !== null)
    return { id, title, problem, counted }
  })

  const variantIds = products.flatMap(p => p.counted.map(m => m.faireVariant.id))
  const stock = await getFaireStock(variantIds)
  if (variantIds.length && !stock.size) throw new Error('Faire didn’t send back any counts, so nothing could be compared')

  return products
    .map(({ counted, ...product }) => ({
      ...product,
      changes: counted.flatMap(({ variant, faireVariant }) => {
        const from = stock.get(faireVariant.id) ?? null
        const to = Math.max(variant.inventory_quantity ?? 0, 0)
        return from === to ? [] : [{ variantId: faireVariant.id, option: faireOptionName(faireVariant), from, to }]
      }),
    }))
    .filter(p => p.changes.length || p.problem)
}

/** Send the counts that are different. */
export async function sendStock(): Promise<{ sent: number; failed: number }> {
  const updates = (await previewStock()).flatMap(p => p.changes)
    .map(({ variantId, to }) => ({ product_variant_id: variantId, on_hand_quantity: to }))
  const failed = (await updateFaireStock(updates)).length
  return { sent: updates.length - failed, failed }
}

// ---- Photos ------------------------------------------------------

interface SiteImage { id: string; url: string; position: number; synced_to_faire: boolean | null; faire_image_id: string | null }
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

/** Remember which photos are the same on both sides, and return the ones that are missing from Faire. */
async function findMissing(product: LinkedProduct, faireImages: FaireImage[]): Promise<SiteImage[]> {
  const onFaire = new Set(faireImages.map(i => i.id))
  const known = new Set(product.product_images.map(i => i.faire_image_id))
  const here = product.product_images.filter(i => !i.faire_image_id || !onFaire.has(i.faire_image_id))
  const there = faireImages.filter(i => !known.has(i.id))

  const pairs = here.length && there.length
    ? await pairSamePhotos(
        here, image => sizedImage(image.url, 256, process.env.NEXT_PUBLIC_SITE_URL),
        there, image => image.url,
      )
    : []
  const pairedWith = new Map(pairs)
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
      const { images } = await getFaireProduct(product.faire_product_id)
      const missing = await findMissing(product, images)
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
  let { images } = await getFaireProduct(product.faire_product_id)
  for (const image of await findMissing(product, images)) {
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
