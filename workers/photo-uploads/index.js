// A small Cloudflare Worker that saves photos and videos added in the admin to our storage.
// For a photo it also makes the smaller versions the site shows, once, so nothing is resized
// when people visit. The site hands out signed links to it (see lib/photo-storage.ts).

const WIDTHS = [320, 640, 960, 1440, 2000] // the same as PHOTO_WIDTHS in lib/image-url.ts
const EMAIL_WIDTHS = [320, 1440] // JPEGs, since some email programs can't show WebP

const KEEP = 'public, max-age=31536000, immutable' // a year is safe: every upload gets a new name

const CORS = {
  'Access-Control-Allow-Origin': '*', // the signed link is what decides who can upload
  'Access-Control-Allow-Methods': 'PUT',
  'Access-Control-Allow-Headers': 'Content-Type',
}

const reply = (status, message) => new Response(message, { status, headers: CORS })

async function isSigned(key, url, secret) {
  const expires = url.searchParams.get('expires') ?? ''
  const signature = url.searchParams.get('signature') ?? ''
  if (!secret || !(Number(expires) > Date.now()) || !/^[0-9a-f]{64}$/.test(signature)) return false
  const encode = text => new TextEncoder().encode(text)
  const hmac = await crypto.subtle.importKey('raw', encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify'])
  const bytes = Uint8Array.from(signature.match(/../g), hex => parseInt(hex, 16))
  return crypto.subtle.verify('HMAC', hmac, bytes, encode(`${key}\n${expires}`))
}

async function saveSize(env, key, photo, width, format) {
  const image = await env.IMAGES.input(new Blob([photo]).stream())
    .transform({ width, fit: 'scale-down', ...(format === 'jpg' && { background: '#ffffff' }) })
    .output({ format: format === 'jpg' ? 'image/jpeg' : 'image/webp', quality: 82 })
  const file = await image.response().arrayBuffer()
  await env.MEDIA.put(`sized/${width}/${key}.${format}`, file, {
    httpMetadata: { contentType: format === 'jpg' ? 'image/jpeg' : 'image/webp', cacheControl: KEEP },
  })
}

const worker = {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return reply(204, null)
    if (request.method !== 'PUT') return reply(405, 'Only uploads are accepted here')

    const url = new URL(request.url)
    const key = url.pathname.slice(1)
    if (!(await isSigned(key, url, env.PHOTO_UPLOAD_SECRET))) return reply(403, 'This upload link has expired. Please try again.')

    const file = await request.arrayBuffer()
    if (key.startsWith('product-images/')) {
      try {
        for (const width of WIDTHS) await saveSize(env, key, file, width, 'webp')
        for (const width of EMAIL_WIDTHS) await saveSize(env, key, file, width, 'jpg')
      } catch (err) {
        console.error(`Could not resize ${key}:`, err)
        return reply(422, 'This photo could not be resized. Try saving it as a JPG or PNG.')
      }
    }
    // The full-size file goes last, so it's only there once all of its smaller versions are
    await env.MEDIA.put(key, file, {
      httpMetadata: { contentType: request.headers.get('Content-Type') ?? undefined, cacheControl: KEEP },
    })
    return reply(200, 'Saved')
  },
}

export default worker
