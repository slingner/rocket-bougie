import { lowestPrice, toCardVariants } from '@/lib/cardVariants'
import { listNewestProducts, searchVisibleProducts, type Product } from '@/lib/db/products'
import type { CardVariant } from '@/components/AddToCartButton'

export type SearchProduct = {
  handle: string
  title: string
  price: number
  imageUrl: string | null
  productId: string
  variants: CardVariant[]
  tags: string[]
}

function toSearchProduct(p: Product): SearchProduct {
  return {
    handle: p.handle,
    title: p.title,
    price: lowestPrice(p.product_variants),
    imageUrl: p.product_images[0]?.url ?? null,
    productId: p.id,
    variants: toCardVariants(p.product_variants),
    tags: p.tags,
  }
}

export async function searchProducts(query: string, limit = 16): Promise<SearchProduct[]> {
  // D1 can't search for more than 50 characters at once
  const text = query.toLowerCase().trim().slice(0, 40)
  if (text.length < 2) return []
  return (await searchVisibleProducts(text, limit)).map(toSearchProduct)
}

export async function getSuggestions(limit = 8): Promise<SearchProduct[]> {
  return (await listNewestProducts(limit)).map(toSearchProduct)
}
