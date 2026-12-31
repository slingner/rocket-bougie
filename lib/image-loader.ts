// Tells next/image where to find each size of a photo (set in next.config.ts)

import { PHOTO_WIDTHS, sizedImage } from './image-url'

export default function imageLoader({ src, width }: { src: string; width: number }): string {
  // next/image only asks for the widths listed in next.config.ts, which are these
  return sizedImage(src, width as (typeof PHOTO_WIDTHS)[number])
}
