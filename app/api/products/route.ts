import { NextRequest, NextResponse } from 'next/server'
import { getShopProducts } from '@/lib/shop-products'

// The next page of products for the shop's infinite scroll
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1)

  const result = await getShopProducts({
    collectionTags: searchParams.get('collectionTags')?.split(',').filter(Boolean),
    typeTags:       searchParams.get('typeTags')?.split(',').filter(Boolean),
    cardCategory:   searchParams.get('cardCategory') ?? undefined,
    sort:           searchParams.get('sort') ?? 'newest',
  }, page)

  return NextResponse.json(result)
}
