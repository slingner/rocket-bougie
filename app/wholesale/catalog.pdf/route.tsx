import { getCloudflareContext } from '@opennextjs/cloudflare'
import { renderToBuffer } from '@react-pdf/renderer'
import WholesaleCatalog, { FONT_FILES, registerFonts } from '@/components/WholesaleCatalog'
import { getCatalogPhotos, getWholesaleCatalog } from '@/lib/wholesale-catalog'

// The wholesale catalog, made from the visible products. The finished PDF is saved and reused.
// Changing a product in the admin makes a new one (lib/revalidate.ts).

export const dynamic = 'force-dynamic'

/** A file from the public folder. */
async function file(path: string): Promise<Buffer> {
  const res = await getCloudflareContext().env.ASSETS!.fetch(`https://assets.local/${path}`)
  if (!res.ok) throw new Error(`No file at ${path} (${res.status})`)
  return Buffer.from(await res.arrayBuffer())
}

export async function GET() {
  const sections = await getWholesaleCatalog()
  const [photos, logo, ...fonts] = await Promise.all([
    getCatalogPhotos(sections.flatMap(section => section.products)),
    file('logo.png'),
    ...FONT_FILES.map(name => file(`fonts/${name}`)),
  ])
  registerFonts(fonts)
  const updated = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Los_Angeles' })
  const pdf = await renderToBuffer(
    <WholesaleCatalog sections={sections} photos={photos} logo={logo} updated={updated} />
  )
  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="rocket-boogie-wholesale-catalog.pdf"',
    },
  })
}
