// Saves product photos and videos in Cloudflare storage (server only)

import { createHmac } from 'crypto'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { EMAIL_WIDTHS, PHOTO_WIDTHS, PHOTOS_URL } from './image-url'
import { sendFile } from './send-file'
import { SITE_URL } from './site'

const UPLOADS_URL = 'https://uploads.rocketboogie.com'

export interface UploadLink {
  /** Where to send the file. It works for ten minutes. */
  uploadUrl: string
  /** The file's address once it's there. */
  url: string
}

/** A signed link for uploading one file, such as `product-images/products/<product id>/<name>.jpg`. */
export function createUploadLink(key: string): UploadLink {
  const secret = process.env.PHOTO_UPLOAD_SECRET
  if (!secret) throw new Error('PHOTO_UPLOAD_SECRET is not set')
  const expires = Date.now() + 10 * 60 * 1000
  const signature = createHmac('sha256', secret).update(`${key}\n${expires}`).digest('hex')
  return { uploadUrl: `${UPLOADS_URL}/${key}?expires=${expires}&signature=${signature}`, url: `${PHOTOS_URL}/${key}` }
}

/** Save a photo we already have on the server. Returns its address. */
export async function savePhoto(key: string, file: Blob): Promise<string> {
  const { uploadUrl, url } = createUploadLink(key)
  await sendFile(uploadUrl, file)
  return url
}

/** Every file saved for a photo or video: the original and, for a photo, its smaller versions. */
function allFiles(url: string): string[] {
  const key = url.startsWith(`${PHOTOS_URL}/`) ? url.slice(PHOTOS_URL.length + 1) : ''
  if (key.startsWith('product-videos/')) return [key]
  if (!key.startsWith('product-images/')) return []
  return [
    key,
    ...PHOTO_WIDTHS.map(width => `sized/${width}/${key}.webp`),
    ...EMAIL_WIDTHS.map(width => `sized/${width}/${key}.jpg`),
  ]
}

/** Delete photos or videos from storage for good. */
export async function deleteFiles(urls: string[]): Promise<void> {
  // The test address shares its storage with the live site. Take this out once the site is live
  if (SITE_URL.endsWith('.workers.dev')) return

  const files = urls.flatMap(allFiles)
  // Storage takes up to 1,000 at a time
  for (let i = 0; i < files.length; i += 1000) {
    await getCloudflareContext().env.MEDIA.delete(files.slice(i, i + 1000))
  }
}

/** Copy a photo, so another product has its own. Returns the copy's address. */
export async function copyPhoto(url: string, productId: string): Promise<string> {
  const { MEDIA } = getCloudflareContext().env
  const files = allFiles(url)
  if (!files.length) return url

  const newUrl = `${PHOTOS_URL}/product-images/products/${productId}/${crypto.randomUUID()}.${url.split('.').pop()}`
  const newFiles = allFiles(newUrl)
  await Promise.all(files.map(async (file, i) => {
    const saved = await MEDIA.get(file)
    if (!saved) throw new Error(`${file} is missing from storage`)
    await MEDIA.put(newFiles[i], saved.body, { httpMetadata: saved.httpMetadata })
  }))
  return newUrl
}
