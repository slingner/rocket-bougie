// The Cloudflare resources the site can use, as named in wrangler.jsonc.
// Types are imported (not global) so they don't change the built-in web types
// the rest of the site relies on.

import type { CacheContext, D1Database, ImagesBinding, R2Bucket, RateLimit, SendEmail } from '@cloudflare/workers-types'

declare global {
  interface CloudflareEnv {
    /** The shop's database */
    DB: D1Database
    /** Product photos and videos (lib/photo-storage.ts) */
    MEDIA: R2Bucket
    /** Converts photos (lib/photo-convert.ts) */
    IMAGES: ImagesBinding
    /** Sends email (lib/email.ts) */
    EMAIL: SendEmail
    /** How often one visitor can ask for a sign-in link */
    SIGN_IN_LIMIT: RateLimit
  }

  interface ExecutionContext {
    waitUntil(promise: Promise<unknown>): void
    /** Clears saved pages. Missing when the site runs on a computer */
    cache?: CacheContext
  }
}

export {}
