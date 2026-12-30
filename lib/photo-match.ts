// Finds the same photo on this site and a marketplace, even after it's been resized or saved again (server only).

import sharp from 'sharp'
import { downloadPhoto } from './etsy'

interface Look { shape: number; pixels: Buffer }

/** A tiny version of a photo, which stays nearly the same when the photo is resized or saved again. */
async function lookOf(url: string): Promise<Look> {
  const photo = sharp(Buffer.from(await (await downloadPhoto(url)).arrayBuffer()))
  const { width, height } = await photo.metadata()
  const pixels = await photo.flatten({ background: '#fff' }).toColourspace('srgb')
    .resize(32, 32, { fit: 'fill' }).raw().toBuffer()
  return { shape: width / height, pixels }
}

// The average difference in brightness, from 0 to 255. Measured on all 229 photos on the site
// (Dec 2026): copies of one photo were at most 5 apart, and different photos of a product at least 16.
const SAME_PHOTO = 10

function difference(a: Look, b: Look): number {
  if (Math.abs(a.shape / b.shape - 1) > 0.05 || a.pixels.length !== b.pixels.length) return Infinity
  let total = 0
  for (let i = 0; i < a.pixels.length; i++) total += Math.abs(a.pixels[i] - b.pixels[i])
  return total / a.pixels.length
}

/** Pair up photos that are the same, closest first. Each photo is used once. */
export async function pairSamePhotos<A, B>(
  here: A[], urlHere: (photo: A) => string,
  there: B[], urlThere: (photo: B) => string,
): Promise<[A, B][]> {
  // If a photo can't be read this stops, because guessing could copy one that's already there
  const [looksHere, looksThere] = await Promise.all([
    Promise.all(here.map(photo => lookOf(urlHere(photo)))),
    Promise.all(there.map(photo => lookOf(urlThere(photo)))),
  ])
  const close = here
    .flatMap((a, i) => there.map((b, j) => ({ a, b, difference: difference(looksHere[i], looksThere[j]) })))
    .filter(pair => pair.difference < SAME_PHOTO)
    .sort((x, y) => x.difference - y.difference)
  const used = new Set<A | B>()
  const pairs: [A, B][] = []
  for (const { a, b } of close) {
    if (used.has(a) || used.has(b)) continue
    used.add(a).add(b)
    pairs.push([a, b])
  }
  return pairs
}
