import type { NextConfig } from 'next'
import { getDeploymentId, initOpenNextCloudflareForDev } from '@opennextjs/cloudflare'

// A new ID for every deploy. When a tab opened before a deploy clicks a link, Next.js sees the ID
// changed and loads the page fresh instead of asking for old files that are gone.
// Kept in the environment so every build worker uses the same ID.
const deploymentId = (process.env.NEXT_DEPLOYMENT_ID ??= getDeploymentId())

const nextConfig: NextConfig = {
  deploymentId,
  generateBuildId: () => deploymentId,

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

// Gives `next dev` the local database from wrangler.jsonc
initOpenNextCloudflareForDev()
