'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/admin-auth'
import { createAdminClient } from '@/lib/supabase/server'
import { createFaireProduct, getFaireProduct, updateFairePrices, updateFaireProduct } from '@/lib/faire'
import type { FairePrice } from '@/lib/faire'
import {
  liveVariants, matchFaireVariants, previewPhotos, retailPrice, sendPhotos, usPrice, FAIRE_VARIANT_COLUMNS,
} from '@/lib/faire-sync'
import type { FairePhotoPreview, PricedVariant } from '@/lib/faire-sync'
import { MAX_SHORT_DESCRIPTION } from '@/lib/faire-text'
import { decodeEntities, stripHtml, textToHtml } from '@/lib/formatting'
import { importProduct } from '@/lib/import-product'
import { revalidateStorefront } from '@/lib/revalidate'
import type { SyncField } from '@/components/admin/marketplace/ListingManager'

/** `warning` means the main step worked but something smaller didn't. */
type Result<T = object> = ({ ok: true; warning?: string } & T) | { ok: false; error: string }

const messageFrom = (err: unknown) => (err instanceof Error ? err.message : 'Unknown error')

// The most Faire allows
const MAX_DESCRIPTION = 3000

async function getLinkedProduct(productId: string) {
  const { data, error } = await createAdminClient()
    .from('products')
    .select(`id, title, description, faire_product_id, product_variants ( ${FAIRE_VARIANT_COLUMNS} )`)
    .eq('id', productId)
    .single()
  if (error) throw new Error('Product not found')
  if (!data.faire_product_id) throw new Error('This product is not linked to Faire')
  return { ...data, faireId: data.faire_product_id as string, variants: data.product_variants as PricedVariant[] }
}

// ---- Linking and importing ---------------------------------------

/** Import a Faire product as a new product. It starts hidden so it can be checked first. */
export async function importFaireProduct(faireId: string): Promise<Result> {
  await requireAdmin()
  try {
    const { data: existing } = await createAdminClient().from('products').select('id').eq('faire_product_id', faireId).limit(1)
    if (existing?.length) return { ok: false, error: 'This product is already imported' }

    const product = await getFaireProduct(faireId)
    const variants = liveVariants(product).map(variant => {
      const [option1 = { name: 'Title', value: 'Default Title' }, option2, option3] = variant.options ?? []
      const { wholesale, retail } = usPrice(variant)
      if (!retail) throw new Error('This product needs a US retail price on Faire first')
      return {
        sku: variant.sku || null,
        option1_name: option1.name, option1_value: option1.value,
        option2_name: option2?.name ?? null, option2_value: option2?.value ?? null,
        option3_name: option3?.name ?? null, option3_value: option3?.value ?? null,
        price: retail,
        retail_price: retail,
        wholesale_price: wholesale,
        inventory_quantity: 0, // stock isn't shared with Faire, so it's filled in here
        inventory_policy: 'deny',
      }
    })
    if (!variants.length) return { ok: false, error: 'Faire has no variants for this product' }

    const result = await importProduct({
      title: decodeEntities(product.name),
      description: textToHtml(product.description ?? ''),
      link: { faire_product_id: faireId },
      source: 'faire',
      sourceId: faireId.replace(/_/g, '-').toLowerCase(),
      variants,
      photos: [...product.images].sort((a, b) => a.sequence - b.sequence)
        .map(image => ({ url: image.url, saved: { synced_to_faire: true, faire_image_id: image.id } })),
    })
    if (result.ok) {
      revalidatePath('/admin/products')
      revalidatePath('/admin/faire')
    }
    return result
  } catch (err) {
    return { ok: false, error: messageFrom(err) }
  }
}

/** Link a product on this site to one that already exists on Faire. */
export async function linkProductToFaire(productId: string, faireId: string): Promise<Result> {
  await requireAdmin()
  const db = createAdminClient()
  const { data: existing } = await db.from('products').select('title').eq('faire_product_id', faireId).neq('id', productId).limit(1)
  if (existing?.length) return { ok: false, error: `Already linked to ${existing[0].title}` }

  const { error } = await db.from('products').update({ faire_product_id: faireId }).eq('id', productId)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/admin/faire')
  revalidatePath(`/admin/products/${productId}`)
  return { ok: true }
}

/** Remove the link on this site. The product on Faire isn't touched. */
export async function unlinkFaireProduct(productId: string): Promise<Result> {
  await requireAdmin()
  const db = createAdminClient()
  const { error } = await db.from('products').update({ faire_product_id: null }).eq('id', productId)
  if (error) return { ok: false, error: error.message }
  // Which photos are on Faire only made sense for that link
  const { error: photoError } = await db.from('product_images')
    .update({ synced_to_faire: false, faire_image_id: null }).eq('product_id', productId)
  revalidatePath('/admin/faire')
  revalidatePath(`/admin/products/${productId}`)
  return { ok: true, warning: photoError ? `Unlinked, but its photos still say they're on Faire (${photoError.message})` : undefined }
}

// ---- Copying text and prices -------------------------------------

/** Copy the chosen parts of a product to Faire. Its short description there may be hand-written, so that's left alone. */
export async function syncProductToFaire(productId: string, fields: SyncField[]): Promise<Result> {
  await requireAdmin()
  try {
    const { title, description, faireId, variants } = await getLinkedProduct(productId)
    const text = stripHtml(description ?? '')
    const copyDescription = fields.includes('description')
    if (copyDescription && !text) return { ok: false, error: 'This product has no description to copy' }
    if (copyDescription && text.length > MAX_DESCRIPTION) {
      return { ok: false, error: `Faire allows ${MAX_DESCRIPTION} characters in a description, and this one has ${text.length}` }
    }

    const copyText = fields.includes('title') || copyDescription
    if (copyText) {
      await updateFaireProduct(faireId, {
        ...(fields.includes('title') && { name: title }),
        ...(copyDescription && { description: text }),
      })
    }
    if (!fields.includes('prices')) return { ok: true }

    try {
      const onFaire = liveVariants(await getFaireProduct(faireId))
      const matches = matchFaireVariants(variants, onFaire)
      const ready = matches.filter(({ variant }) => Number(variant.wholesale_price) > 0)
      const failed = await updateFairePrices(ready.map(({ variant, faireVariant }) => {
        const inCents = (price: number) => ({ amount_minor: Math.round(Number(price) * 100), currency: 'USD' })
        const usa: FairePrice = {
          geo_constraint: { country: 'USA' },
          wholesale_price: inCents(variant.wholesale_price!),
          retail_price: inCents(retailPrice(variant)),
        }
        // Prices for other countries are sent back as they are, so they aren't lost
        const others = (faireVariant.prices ?? []).filter(p => p.geo_constraint.country !== 'USA')
        return { product_variant_id: faireVariant.id, prices: [usa, ...others] }
      }))
      const skipped = [
        // Options that are only sold here are fine. Ones on Faire that aren't here need a look
        [onFaire.length - matches.length, 'on Faire don\'t match an option here'],
        [matches.length - ready.length, 'have no wholesale price here'],
        [failed.length, 'were turned down by Faire'],
      ].flatMap(([count, why]) => (count ? [`${count} ${why}`] : []))
      return { ok: true, warning: skipped.length ? `Some variant prices weren't changed: ${skipped.join(', ')}` : undefined }
    } catch (err) {
      if (!copyText) throw err
      return { ok: true, warning: `The text was updated, but not the prices: ${messageFrom(err)}` }
    }
  } catch (err) {
    return { ok: false, error: messageFrom(err) }
  }
}

/** Replace the chosen parts of a product with the ones on Faire. The price shoppers pay here never changes. */
export async function pullFromFaire(productId: string, fields: SyncField[]): Promise<Result> {
  await requireAdmin()
  try {
    const { faireId, variants } = await getLinkedProduct(productId)
    const product = await getFaireProduct(faireId)
    if (fields.includes('description') && !product.description) return { ok: false, error: 'Faire has no description for this product' }
    const db = createAdminClient()
    const updated_at = new Date().toISOString()

    const { error } = await db.from('products').update({
      ...(fields.includes('title') && { title: decodeEntities(product.name) }),
      ...(fields.includes('description') && { description: textToHtml(product.description!) }),
      updated_at,
    }).eq('id', productId)
    if (error) return { ok: false, error: error.message }

    let missed = 0
    if (fields.includes('prices')) {
      const onFaire = liveVariants(product)
      const matches = matchFaireVariants(variants, onFaire)
      const results = await Promise.all(matches.map(async ({ variant, faireVariant }) => {
        const { wholesale, retail } = usPrice(faireVariant)
        if (!wholesale && !retail) return false
        const { error } = await db.from('product_variants').update({
          ...(wholesale && { wholesale_price: wholesale }),
          ...(retail && { retail_price: retail }),
          updated_at,
        }).eq('id', variant.id)
        return !error
      }))
      missed = onFaire.length - results.filter(Boolean).length
    }

    revalidatePath('/admin/faire')
    revalidatePath(`/admin/products/${productId}`)
    revalidateStorefront()
    return { ok: true, warning: missed ? `${missed} price(s) on Faire could not be copied to an option here` : undefined }
  } catch (err) {
    return { ok: false, error: messageFrom(err) }
  }
}

// ---- Photos ------------------------------------------------------

/** Which photos these products are missing on Faire. Nothing is sent. */
export async function previewFairePhotos(productIds: string[]): Promise<Result<{ products: FairePhotoPreview[] }>> {
  await requireAdmin()
  try {
    return { ok: true, products: await previewPhotos(productIds) }
  } catch (err) {
    return { ok: false, error: messageFrom(err) }
  }
}

/** Send Faire the photos that this product is missing there. */
export async function sendFairePhotos(productId: string): Promise<Result> {
  await requireAdmin()
  try {
    await sendPhotos(productId)
    return { ok: true }
  } catch (err) {
    return { ok: false, error: messageFrom(err) }
  }
}

// ---- Creating a draft --------------------------------------------

/**
 * Create a draft on Faire from a product. Retailers can't see it until it's published there.
 * It has no stock count, so Faire doesn't limit how many can be ordered.
 */
export async function createFaireDraft(productId: string, shortDescription: string): Promise<Result> {
  await requireAdmin()
  const short_description = shortDescription.trim()
  if (!short_description) return { ok: false, error: 'Add a short description first' }
  if (short_description.length > MAX_SHORT_DESCRIPTION) {
    return { ok: false, error: `The short description can be ${MAX_SHORT_DESCRIPTION} characters at most` }
  }
  const supabase = await createAdminClient()

  const { data: product } = await supabase
    .from('products')
    .select(`
      id, title, description, handle,
      product_variants ( id, sku, price, compare_at_price, wholesale_price, retail_price, option1_name, option1_value, option2_name, option2_value ),
      product_images!product_images_product_id_fkey ( id, url, position )
    `)
    .eq('id', productId)
    .single()

  if (!product) return { ok: false, error: 'Product not found' }

  const plainDescription = stripHtml(product.description ?? '')
  if (plainDescription.length < 50) {
    return { ok: false, error: `Description is too short for Faire (${plainDescription.length} chars — minimum 50). Add more detail to the description and try again.` }
  }

  if (plainDescription.length > MAX_DESCRIPTION) {
    return { ok: false, error: `Faire allows ${MAX_DESCRIPTION} characters in a description, and this one has ${plainDescription.length}` }
  }

  type Variant = {
    id: string; sku: string | null; price: number; compare_at_price: number | null
    wholesale_price: number | null; retail_price: number | null
    option1_name: string | null; option1_value: string | null
    option2_name: string | null; option2_value: string | null
  }

  const dbVariants = product.product_variants as Variant[]

  // Build variant_option_sets (required by Faire v2) from the unique option names/values
  const optionSetMap: Record<string, Set<string>> = {}
  for (const v of dbVariants) {
    if (v.option1_name && v.option1_value && v.option1_name !== 'Title') {
      optionSetMap[v.option1_name] ??= new Set()
      optionSetMap[v.option1_name].add(v.option1_value)
    }
    if (v.option2_name && v.option2_value) {
      optionSetMap[v.option2_name] ??= new Set()
      optionSetMap[v.option2_name].add(v.option2_value)
    }
  }
  const variantOptionSets = Object.entries(optionSetMap).map(([name, values]) => ({
    name, values: Array.from(values),
  }))

  const variants = dbVariants.length > 0
    ? dbVariants.map((v, i) => {
        const options: { name: string; value: string }[] = []
        if (v.option1_name && v.option1_value && v.option1_name !== 'Title')
          options.push({ name: v.option1_name, value: v.option1_value })
        if (v.option2_name && v.option2_value)
          options.push({ name: v.option2_name, value: v.option2_value })
        const retailCents = Math.round(retailPrice(v) * 100)
        const wholesaleCents = v.wholesale_price
          ? Math.round(Number(v.wholesale_price) * 100)
          : Math.round(retailCents * 0.5)
        const sku = v.sku || `${product.handle ?? productId.slice(-8)}-${String(i + 1).padStart(3, '0')}`
        return {
          idempotence_token: `${productId}-draft-${sku}`,
          sku,
          options,
          prices: [{
            geo_constraint: { country: 'USA' },
            wholesale_price: { amount_minor: wholesaleCents, currency: 'USD' },
            retail_price: { amount_minor: retailCents, currency: 'USD' },
          }],
        }
      })
    : [{
        idempotence_token: `${productId}-draft-v001`,
        sku: `${product.handle ?? productId.slice(-8)}-001`,
        options: [],
        prices: [{
          geo_constraint: { country: 'USA' },
          wholesale_price: { amount_minor: 0, currency: 'USD' },
          retail_price: { amount_minor: 0, currency: 'USD' },
        }],
      }]

  type Image = { id: string; url: string; position: number }
  const images = [...(product.product_images as Image[])]
    .sort((a, b) => a.position - b.position)
    .map(img => ({ url: img.url }))

  const payload = {
    idempotence_token: `${productId}-draft`,
    name: product.title,
    short_description,
    description: plainDescription,
    lifecycle_state: 'DRAFT' as const,
    unit_multiplier: 1,
    minimum_order_quantity: 0,
    made_in_country: 'USA',
    variant_option_sets: variantOptionSets,
    variants,
    images,
  }
  try {
    const faireProduct = await createFaireProduct(payload)

    const { error: linkError } = await supabase
      .from('products')
      .update({ faire_product_id: faireProduct.id })
      .eq('id', productId)
    if (linkError) return { ok: false, error: `The draft was created, but the link could not be saved here (${linkError.message})` }

    // Mark all images as synced — they were included in the create payload
    await supabase
      .from('product_images')
      .update({ synced_to_faire: true })
      .eq('product_id', productId)

    revalidatePath(`/admin/products/${productId}`)
    revalidatePath('/admin/faire')
    const guessed = dbVariants.filter(v => !v.wholesale_price).length
    return {
      ok: true,
      warning: guessed ? `Draft created. ${guessed} option(s) had no wholesale price, so half of retail was used.` : undefined,
    }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to create Faire draft' }
  }
}
