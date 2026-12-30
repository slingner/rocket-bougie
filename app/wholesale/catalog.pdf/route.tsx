import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { renderToBuffer } from '@react-pdf/renderer'
import sharp from 'sharp'
import WholesaleCatalog from '@/components/WholesaleCatalog'
import { getCatalogPhotos, getWholesaleCatalog } from '@/lib/wholesale-catalog'

// The wholesale catalog, made from the products in Supabase. The finished PDF is saved and reused.
// Changing a product in the admin makes a new one (revalidateStorefront in lib/revalidate.ts).

export const revalidate = 86400
export const maxDuration = 60

const file = (name: string) => readFile(path.join(process.cwd(), name))

export async function GET() {
  const sections = await getWholesaleCatalog()
  const [photos, logo, rocket] = await Promise.all([
    getCatalogPhotos(sections.flatMap(section => section.products)),
    file('public/logo.png'),
    file('assets/rocket.webp').then(webp => sharp(webp).resize({ height: 260 }).png().toBuffer()),
  ])
  const updated = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Los_Angeles' })
  const pdf = await renderToBuffer(
    <WholesaleCatalog sections={sections} photos={photos} logo={logo} rocket={rocket} updated={updated} />
  )
  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="rocket-boogie-wholesale-catalog.pdf"',
    },
  })
}
