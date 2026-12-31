import { NextResponse } from 'next/server'
import { listCollections } from '@/lib/db/products'

export const dynamic = 'force-dynamic'

// The collections in the site's menu
export async function GET() {
  const collections = await listCollections()
  return NextResponse.json(collections.map(c => ({ label: c.name, slug: c.slug, img: c.thumbnail_url })))
}
