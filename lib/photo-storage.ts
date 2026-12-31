// Saves product photos and videos in Cloudflare storage (server only)

import { createHmac } from 'crypto'
import { PHOTOS_URL } from './image-url'
import { sendFile } from './send-file'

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
