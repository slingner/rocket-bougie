// What Cloudflare runs: the Next.js site built by OpenNext, plus the saved copies of its public
// pages and the daily jobs.
//
// Kept out of tsconfig.json because .open-next/ only exists after a build. Wrangler bundles this
// file itself.

import handler from './.open-next/worker.js'
import { emailImage, PHOTOS_URL } from './lib/image-url'
import yogaWasm from './workers/yoga.wasm'

// Lays out the wholesale catalog PDF. Cloudflare only runs WebAssembly that was uploaded with the
// site, so this is the file from inside the yoga-layout package (see patches/)
globalThis.YOGA_WASM = yogaWasm

// Pages that are the same for everyone. Cloudflare keeps a copy so most visits don't run any code.
// Never add a page that shows something about the visitor.
const SHARED = [
  /^\/$/,
  /^\/(shop|search|events|wholesale|sitemap\.xml)$/,
  /^\/wholesale\/catalog\.pdf$/,
  /^\/(products|feeds)\/[^/]+$/,
  /^\/api\/(products|search|suggestions|collections)$/,
  /^\/api\/products\/[^/]+\/photos$/,
]

/** Say how long a page may be kept. Anything we don't name here is never saved. */
function withCaching(request: Request, url: URL, response: Response): Response {
  const shared = request.method === 'GET'
    && response.status === 200
    && SHARED.some(path => path.test(url.pathname))
    && !response.headers.has('set-cookie')
    // Next.js asks for the parts of a page this way when someone clicks a link. The two always go
    // together, and if they didn't, the wrong kind of page could be saved
    && request.headers.has('rsc') === url.searchParams.has('_rsc')

  if (!shared) {
    const uncached = new Response(response.body, response)
    if (!uncached.headers.has('cache-control')) uncached.headers.set('cache-control', 'private, no-store')
    return uncached
  }

  const saved = new Response(response.body, response)
  // Browsers check back every time, and Cloudflare answers from its copy. Changes in the admin
  // clear the copies (lib/revalidate.ts)
  saved.headers.set('cache-control', 'public, max-age=0, must-revalidate')
  // The PDF takes much longer to make than a page
  const seconds = url.pathname.endsWith('.pdf') ? 86400 : 3600
  saved.headers.set('cloudflare-cdn-cache-control', `public, max-age=${seconds}, stale-while-revalidate=86400, stale-if-error=86400`)
  saved.headers.set('cache-tag', 'shop')
  return saved
}

// Which job runs at each time in wrangler.jsonc (UTC)
const JOBS = {
  '0 6 * * *': 'faire-sync',
  '0 9 * * *': 'etsy-stock',
  '0 10 * * *': 'etsy-photos',
  '0 16 * * *': 'unshipped-orders',
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)

    // Emails sent before the photos moved to Cloudflare still ask for them here
    if (url.pathname === '/_next/image') {
      const photo = emailImage(url.searchParams.get('url') ?? '', 1440)
      if (!photo.startsWith(`${PHOTOS_URL}/`)) return new Response(null, { status: 404 })
      // Cloudflare refuses answers from this address that don't say they're images
      return new Response(null, { status: 308, headers: { location: photo, 'content-type': 'image/jpeg' } })
    }

    const response = withCaching(request, url, await handler.fetch(request, env, ctx))
    // Keep the test address out of Google. Take this out once rocketboogie.com points here
    if (url.hostname.endsWith('.workers.dev')) response.headers.set('x-robots-tag', 'noindex')
    return response
  },

  async scheduled(controller, env, ctx) {
    // Run the job as an ordinary request to the site, so it has the same database access as every page
    const job = JOBS[controller.cron]
    const response = await handler.fetch(new Request(`https://rocketboogie.com/api/cron/${job}`, {
      headers: { authorization: `Bearer ${env.CRON_SECRET}` },
    }), env, ctx)
    const result = await response.text()
    if (!response.ok) throw new Error(`${job} failed (${response.status}): ${result}`)
    console.log(job, result)
  },
}
