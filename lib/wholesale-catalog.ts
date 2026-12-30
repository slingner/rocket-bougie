// The products in the wholesale catalog PDF (server only)

import sharp from 'sharp'
import { toCardVariants, type RawVariant } from './cardVariants'
import { retailPrice, type PricedVariant } from './faire-sync'
import { stripHtml } from './formatting'
import { sizedImage } from './image-url'
import { typeSections } from './shop-products'
import { createAdminClient } from './supabase/server'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://rocketboogie.com'

export interface CatalogProduct {
  id: string
  title: string
  description: string
  imageUrl: string | null
  options: { id: string; size: string; sku: string; wholesale: number; retail: number }[]
}

export interface CatalogSection { slug: string; label: string; products: CatalogProduct[] }

type Variant = RawVariant & Pick<PricedVariant, 'compare_at_price' | 'wholesale_price' | 'retail_price'> & { sku: string | null }

export interface CatalogRow {
  id: string
  title: string
  description: string | null
  tags: string[] | null
  thumbnail_image_id: string | null
  product_variants: Variant[]
  product_images: { id: string; url: string; position: number }[]
}

const SIZE = /(\d+(?:\.\d+)?)\s*["”]?\s*x\s*(\d+(?:\.\d+)?)\s*["”]/i

/** The size written in a description, for products that don't have sizes to choose from. */
function sizeFrom(text: string): string {
  const match = text.match(SIZE)
  return match ? `${match[1]}" x ${match[2]}"` : ''
}

/** The first sentence or two about how it's made. The size has its own column, so it's left out. */
export function shortDescription(html: string | null): string {
  const text = stripHtml((html ?? '').replace(/<\/(li|div|h\d)>/gi, '\n'))
  const details = text.split(/The Details:/i).pop()!
  const sentences = details
    .replace(new RegExp(`^\\s*Size:\\s*${SIZE.source}`, 'i'), '')
    .split(/\n|(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => s && !/^please note/i.test(s) && !/^(size:\s*)?[\d.]+\s*["”]?\s*x\s*[\d.]+\s*["”]?$/i.test(s))
    .map(s => (/[.!?]$/.test(s) ? s : `${s}.`))

  let short = sentences.shift() ?? ''
  for (const sentence of sentences) {
    if (short.length + sentence.length > 150) break
    short += ` ${sentence}`
  }
  return short
}

/** Sort products into the shop's sections. Only options with a wholesale price are listed. */
export function toCatalog(rows: CatalogRow[]): CatalogSection[] {
  const sections = new Map<string, CatalogSection>(
    [...typeSections, { slug: 'more', label: 'More' }].map(({ slug, label }) => [slug, { slug, label, products: [] }])
  )

  for (const row of rows) {
    const variants = row.product_variants.filter(v => Number(v.wholesale_price) > 0)
    if (variants.length === 0) continue

    const description = stripHtml(row.description ?? '')
    const images = [...row.product_images].sort((a, b) => a.position - b.position)
    const tags = row.tags ?? []
    // Sticker packs can also be tagged as stickers
    const type = tags.includes('sticker-pack')
      ? 'sticker-packs'
      : typeSections.find(section => section.tags.some(tag => tags.includes(tag)))?.slug ?? 'more'

    sections.get(type)!.products.push({
      id: row.id,
      title: row.title,
      description: shortDescription(row.description),
      imageUrl: (images.find(i => i.id === row.thumbnail_image_id) ?? images[0])?.url ?? null,
      options: toCardVariants(variants).map(({ id, label }) => {
        const variant = variants.find(v => v.id === id)!
        return {
          id,
          size: label || sizeFrom(description),
          sku: variant.sku ?? '',
          wholesale: Number(variant.wholesale_price),
          retail: retailPrice(variant),
        }
      }),
    })
  }
  return [...sections.values()].filter(section => section.products.length > 0)
}

/** Sold-out products are kept, the same as on Faire, since stores can order more than what's in stock. */
export async function getWholesaleCatalog(): Promise<CatalogSection[]> {
  const { data, error } = await createAdminClient()
    .from('products')
    .select(`
      id, title, description, tags, thumbnail_image_id,
      product_variants ( id, sku, price, compare_at_price, wholesale_price, retail_price, option1_name, option1_value, option2_value, inventory_quantity, inventory_policy ),
      product_images!product_images_product_id_fkey ( id, url, position )
    `)
    .eq('hidden', false)
    .neq('fulfillment_service', 'gift_card')
    .order('title')
  if (error) throw new Error(error.message)
  return toCatalog(data as CatalogRow[])
}

/** The width and height are shares of the longer side, so a square photo is 1 by 1. */
export interface CatalogPhoto { data: Buffer; width: number; height: number }

/** Small JPEGs of the product photos by product ID. PDFs can't hold WebP, and full-size photos would make a huge file. */
export async function getCatalogPhotos(products: CatalogProduct[]): Promise<Map<string, CatalogPhoto>> {
  const photos = new Map<string, CatalogPhoto>()
  const queue = products.filter(p => p.imageUrl)

  async function work() {
    for (let product = queue.shift(); product; product = queue.shift()) {
      try {
        const res = await fetch(sizedImage(product.imageUrl!, 384, siteUrl), { signal: AbortSignal.timeout(15_000) })
        if (!res.ok) throw new Error(`status ${res.status}`)
        const { data, info } = await sharp(Buffer.from(await res.arrayBuffer()))
          .resize(260, 260, { fit: 'inside' })
          .flatten({ background: '#ffffff' })
          .jpeg({ quality: 82 })
          .toBuffer({ resolveWithObject: true })
        const longest = Math.max(info.width, info.height)
        photos.set(product.id, { data, width: info.width / longest, height: info.height / longest })
      } catch (err) {
        // One missing photo shouldn't stop the whole catalog
        console.error(`[wholesale catalog] No photo for ${product.title}:`, err)
      }
    }
  }
  await Promise.all(Array.from({ length: 8 }, work))
  return photos
}
