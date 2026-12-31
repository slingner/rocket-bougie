// Product photos and videos live in Cloudflare storage. Every photo has smaller versions saved
// next to it, made once when it's uploaded (see workers/photo-uploads).

export const PHOTOS_URL = 'https://photos.rocketboogie.com'

/** The widths saved for every photo. A photo is never enlarged, so a small one stops at its own width. */
export const PHOTO_WIDTHS = [320, 640, 960, 1440, 2000] as const
type PhotoWidth = (typeof PHOTO_WIDTHS)[number]

/** The widths also saved as JPEGs, for emails and link previews. */
export const EMAIL_WIDTHS = [320, 1440] as const

// The database still has the photos' old Supabase addresses until it's updated. The rest of the
// address is the same in both places. Take Supabase out of this once it is.
const OURS = /^https:\/\/(?:photos\.rocketboogie\.com|[^/]+\.supabase\.co\/storage\/v1\/object\/public)\/(product-images\/.+)$/

/** A smaller version of a product photo. Anything that isn't one of our photos is returned unchanged. */
export function sizedImage(url: string, width: PhotoWidth): string {
  const photo = url.match(OURS)?.[1]
  return photo ? `${PHOTOS_URL}/sized/${width}/${photo}.webp` : url
}

/** The same, as a JPEG, for emails and link previews. Some email programs can't show WebP. */
export function emailImage(url: string, width: (typeof EMAIL_WIDTHS)[number]): string {
  const photo = url.match(OURS)?.[1]
  return photo ? `${PHOTOS_URL}/sized/${width}/${photo}.jpg` : url
}
