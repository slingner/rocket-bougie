import { unstable_cache } from 'next/cache'
import { createPublicClient } from '@/lib/supabase/server'
import { lowestPrice, toCardVariants, type RawVariant } from '@/lib/cardVariants'

// Product lists for the shop page and its infinite scroll. The shop page reads the URL's
// filters, so the page itself can't be cached, but these lists can. Admin changes refresh
// them right away (revalidateStorefront in lib/revalidate.ts).
const CACHE = { tags: ['shop'], revalidate: 3600 }

export const PAGE_SIZE = 24

// The wholesale catalog's sections. Shops order packs separately from single stickers.
export const typeSections = [
  { slug: 'stickers',      label: 'Stickers',       tags: ['sticker'] },
  { slug: 'sticker-packs', label: 'Sticker Packs',  tags: ['sticker-pack'] },
  { slug: 'prints',        label: 'Prints',          tags: ['print'] },
  { slug: 'mini-prints',   label: 'Mini Prints',     tags: ['mini-print'] },
  { slug: 'cards',         label: 'Greeting Cards',  tags: ['greeting-card'] },
]

// The shop's sections, where the packs are in with the stickers
export const shopSections = typeSections
  .filter(section => section.slug !== 'sticker-packs')
  .map(section => section.slug === 'stickers' ? { ...section, tags: ['sticker', 'sticker-pack'] } : section)

const PRODUCT_SELECT = `
  id, handle, title, tags, thumbnail_image_id,
  product_variants (id, price, option1_name, option1_value, option2_value, inventory_quantity, inventory_policy),
  product_images!product_images_product_id_fkey (id, url, alt_text, position)
`

type RawImage   = { id: string; url: string; alt_text: string | null; position: number }

function mapProduct(p: {
  id: string; handle: string; title: string; tags: string[] | null; thumbnail_image_id?: string | null
  product_variants: unknown; product_images: unknown
}) {
  const variants  = (p.product_variants ?? []) as RawVariant[]
  const images    = ((p.product_images ?? []) as RawImage[]).sort((a, b) => a.position - b.position)
  const thumbnail = p.thumbnail_image_id ? (images.find(i => i.id === p.thumbnail_image_id) ?? images[0]) : images[0]
  return {
    id: p.id, handle: p.handle, title: p.title,
    price: lowestPrice(variants),
    imageUrl: thumbnail?.url ?? null,
    imageAlt: thumbnail?.alt_text ?? null,
    productId: p.id,
    variants: toCardVariants(variants),
    tags: p.tags ?? [],
  }
}

export const getShopCollections = unstable_cache(async () => {
  const { data, error } = await createPublicClient()
    .from('collections')
    .select('slug, name, tags, title_uppercase, description')
    .eq('hidden', false)
    .order('sort_order', { ascending: true })
  if (error) throw new Error(error.message)
  return data
}, ['shop-collections'], CACHE)

/** The newest few products with any of these tags, for the shop's front page. */
export const getShopSection = unstable_cache(async (tags: string[]) => {
  const { data, error } = await createPublicClient()
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('hidden', false)
    .overlaps('tags', tags)
    .order('created_at', { ascending: false })
    .limit(4)
  if (error) throw new Error(error.message)
  return data.map(mapProduct)
}, ['shop-section'], CACHE)

export interface ShopFilters {
  collectionTags?: string[]
  typeTags?: string[]
  cardCategory?: string
  sort?: string
}

/** One page of the filtered shop. Pages start at 1. */
export const getShopProducts = unstable_cache(async (filters: ShopFilters, page: number) => {
  const { collectionTags, typeTags, cardCategory, sort } = filters
  const byPrice = sort === 'price_asc' || sort === 'price_desc'
  const from = (page - 1) * PAGE_SIZE

  let query = createPublicClient()
    .from('products')
    .select(PRODUCT_SELECT, { count: 'exact' })
    .eq('hidden', false)

  if (sort === 'name_asc')       query = query.order('title', { ascending: true })
  else if (sort === 'name_desc') query = query.order('title', { ascending: false })
  else                           query = query.order('created_at', { ascending: false })
  query = query.order('id') // breaks ties, so no product repeats or goes missing between pages

  if (collectionTags?.length) query = query.overlaps('tags', collectionTags)
  if (typeTags?.length)       query = query.overlaps('tags', typeTags)
  if (cardCategory)           query = query.contains('tags', [cardCategory])

  // Prices live on variants, so the database can't sort by them: get everything, then sort
  const { data, count, error } = await (byPrice ? query : query.range(from, from + PAGE_SIZE - 1))
  // PGRST103 is a page past the last product
  if (error && error.code !== 'PGRST103') throw new Error(error.message)

  let products = (data ?? []).map(mapProduct)
  if (byPrice) {
    products.sort((a, b) => sort === 'price_asc' ? a.price - b.price : b.price - a.price)
    products = products.slice(from, from + PAGE_SIZE)
  }
  return { products, totalCount: count ?? 0 }
}, ['shop-products'], CACHE)
