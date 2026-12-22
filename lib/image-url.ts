// Widths the image optimizer is set up to make (see next.config.ts)
type ImageWidth = 64 | 128 | 256 | 384 | 640 | 828 | 1080 | 1200 | 1920

/**
 * A small version of a product image, for places that can't use next/image (emails, share
 * images, plain <img> tags). The originals in Supabase average over 1 MB, so linking to them
 * directly uses up the monthly download allowance quickly.
 *
 * Pass `siteUrl` when the link is used outside the site. Images stored anywhere other than
 * Supabase are returned unchanged, since the optimizer only accepts ours.
 */
export function sizedImage(url: string, width: ImageWidth, siteUrl = ''): string {
  if (!/^https:\/\/[^/]+\.supabase\.co\/storage\/v1\/object\/public\//.test(url)) return url
  return `${siteUrl}/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=75`
}
