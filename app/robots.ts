import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Private pages, and the same shop pages in another order
        disallow: ['/admin', '/account', '/auth', '/order', '/review', '/unsubscribe', '/shop?*sort='],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
