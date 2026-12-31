import { toCard } from '@/lib/cardVariants'
import { filterProducts, listNewestProducts } from '@/lib/db/products'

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

/** The newest few products with any of these tags, for the shop's front page. */
export async function getShopSection(tags: string[]) {
  return (await listNewestProducts(4, tags)).map(toCard)
}

export interface ShopFilters {
  collectionTags?: string[]
  typeTags?: string[]
  cardCategory?: string
  sort?: string
}

/** One page of the filtered shop. Pages start at 1. */
export async function getShopProducts({ collectionTags, typeTags, cardCategory, sort }: ShopFilters, page: number) {
  const tagLists = [collectionTags, typeTags, cardCategory ? [cardCategory] : undefined].filter(tags => tags?.length) as string[][]
  const products = (await filterProducts(tagLists, sort === 'name_asc' || sort === 'name_desc' ? sort : 'newest')).map(toCard)

  if (sort === 'price_asc')  products.sort((a, b) => a.price - b.price)
  if (sort === 'price_desc') products.sort((a, b) => b.price - a.price)

  const from = (page - 1) * PAGE_SIZE
  return { products: products.slice(from, from + PAGE_SIZE), totalCount: products.length }
}
