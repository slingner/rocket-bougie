import { SITE_URL } from '@/lib/site'
import { MetadataRoute } from 'next'
import { listProducts } from '@/lib/db/products'


export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const productUrls: MetadataRoute.Sitemap = (await listProducts()).map(p => ({
    url: `${SITE_URL}/products/${p.handle}`,
    lastModified: new Date(p.updated_at),
    changeFrequency: 'weekly',
    priority: 0.8,
  }))

  return [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${SITE_URL}/shop`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    ...productUrls,
  ]
}
