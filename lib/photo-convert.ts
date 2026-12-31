// Changes photos with Cloudflare Images (server only)

import { getCloudflareContext } from '@opennextjs/cloudflare'

const images = () => getCloudflareContext().env.IMAGES

/** The photo as a JPEG on a white background. */
export async function toJpeg(photo: Blob): Promise<Blob> {
  const result = await images().input(photo.stream() as never).output({ format: 'image/jpeg', quality: 92, background: '#ffffff' })
  return result.response().blob() as unknown as Promise<Blob>
}

export interface TinyPhoto { width: number; height: number; pixels: Uint8Array }

/** Every pixel's red, green, blue and alpha after squeezing the photo to a small square, with its original size. */
export async function toTinyPixels(photo: Blob, size: number): Promise<TinyPhoto> {
  const [info, result] = await Promise.all([
    images().info(photo.stream() as never),
    images().input(photo.stream() as never)
      .transform({ width: size, height: size, fit: 'squeeze' })
      .output({ format: 'rgba', background: '#ffffff' }),
  ])
  if (!('width' in info)) throw new Error('Could not read a photo')
  return { width: info.width, height: info.height, pixels: new Uint8Array(await result.response().arrayBuffer()) }
}
