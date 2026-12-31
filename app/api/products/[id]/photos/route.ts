import { NextResponse } from 'next/server'
import { getProductById } from '@/lib/db/products'

// A product's photos for the quick view, and which one shows each option
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const product = await getProductById((await params).id)
  if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 })

  const images = product.product_images.map(({ id, url, alt_text }) => ({ id, url, alt_text }))
  const variantImages = Object.fromEntries(product.product_variants.flatMap(v => {
    const image = images.find(i => i.id === v.image_id)
    return image ? [[v.id, image.url]] : []
  }))
  return NextResponse.json({ images, variantImages })
}
