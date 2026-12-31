import { getCloudflareContext } from '@opennextjs/cloudflare'

/**
 * Cloudflare keeps a copy of the shop's pages (see worker.ts), so call this after changes that
 * shoppers can see. The pages are made again the next time someone visits.
 */
export function revalidateStorefront() {
  const { ctx } = getCloudflareContext()
  // There's no saved copy when the site runs on a computer, so no cache to clear either
  const purge = ctx.cache?.purge({ tags: ['shop'] }).then(({ success, errors }) => {
    if (!success) console.error('Could not clear the saved pages:', errors)
  })
  if (purge) ctx.waitUntil(purge)
}
