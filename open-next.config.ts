import { defineCloudflareConfig } from '@opennextjs/cloudflare'
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache'

// Pages that never change (About, FAQ and so on) are built once and served as files. Every other
// page is made on request, and Cloudflare keeps a copy of the public ones (see worker.ts), so
// Next.js doesn't need a cache of its own.
export default defineCloudflareConfig({ incrementalCache: staticAssetsIncrementalCache })
