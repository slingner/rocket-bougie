import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // The wholesale catalog reads these when it's made, so they need to go along with it to Vercel
  outputFileTracingIncludes: {
    '/wholesale/catalog.pdf': ['./assets/fonts/*.woff', './public/logo.png'],
  },

  // Old links to the Sticker Club page
  redirects: async () => [{ source: '/sticker-club', destination: '/shop?type=stickers', permanent: false }],

  images: {
    // The sizes are already saved in Cloudflare storage, so nothing is resized when people visit
    loader: 'custom',
    loaderFile: './lib/image-loader.ts',

    // Together these are PHOTO_WIDTHS in lib/image-url.ts
    deviceSizes: [640, 960, 1440, 2000],
    imageSizes: [320],
  },
}

export default nextConfig
