// The wholesale catalog PDF. It's drawn with react-pdf, which has its own building blocks
// (View, Text, Image) and can't use the site's CSS, so the site's colors and fonts are repeated here.

/* eslint-disable jsx-a11y/alt-text -- react-pdf images don't have alt text */

import { Document, Font, Image, Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import type { CatalogPhoto, CatalogProduct, CatalogSection } from '@/lib/wholesale-catalog'
import { SECTION_COLORS, TERMS } from '@/lib/wholesale-terms'

export const FONT_FILES = [
  'instrument-sans-400.woff', 'instrument-sans-400-italic.woff', 'instrument-sans-600.woff', 'instrument-serif-normal.woff', 'instrument-serif-italic.woff',
] as const

/** Do this before making the PDF. The files are in the same order as FONT_FILES. */
export function registerFonts(files: Buffer[]) {
  const [sans, sansItalic, sansBold, serif, serifItalic] = files.map(file => `data:font/woff;base64,${file.toString('base64')}`)
  Font.register({ family: 'Sans', fonts: [{ src: sans }, { src: sansItalic, fontStyle: 'italic' }, { src: sansBold, fontWeight: 600 }] })
  Font.register({ family: 'Serif', fonts: [{ src: serif }, { src: serifItalic, fontStyle: 'italic' }] })
}
Font.registerHyphenationCallback(word => [word]) // never split a word across lines

// Same as app/globals.css
const BACKGROUND = '#faf9f6'
const FOREGROUND = '#1a1a1a'
const ACCENT = '#EAA221'
const BORDER = '#e8e4de'
const SOFT = '#6f6c67'

const PHOTO = 60

// Heights in points (72 to an inch), used to plan the pages
const PAGE_SPACE = 718 // between the top and bottom margins
const HEADER = 162     // the title and terms on the first page
const BAND = 37
const ROW = 73
const SECTION_GAP = 18

const s = StyleSheet.create({
  page: { backgroundColor: BACKGROUND, color: FOREGROUND, fontFamily: 'Sans', fontSize: 8.5, paddingTop: 30, paddingBottom: 44, paddingHorizontal: 36 },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  title: { fontFamily: 'Serif', fontSize: 42, letterSpacing: -0.8, lineHeight: 1 },
  subtitle: { color: SOFT, fontSize: 9.5, marginTop: 8 },
  logo: { width: 118 },

  terms: { flexDirection: 'row', backgroundColor: '#ffffff', border: `1 solid ${BORDER}`, borderRadius: 10 },
  term: { flex: 1, paddingVertical: 10, paddingHorizontal: 11 },
  termLabel: { fontWeight: 600, fontSize: 7, letterSpacing: 0.6, textTransform: 'uppercase', color: '#8a6415', marginBottom: 4 },
  termText: { fontSize: 8, lineHeight: 1.45 },
  link: { color: FOREGROUND, fontWeight: 600, textDecoration: 'none' },

  band: { height: BAND - 3, flexDirection: 'row', alignItems: 'center', borderRadius: 9, paddingHorizontal: 12, marginBottom: 3 },
  bandTitle: { flex: 1, fontFamily: 'Serif', fontStyle: 'italic', fontSize: 19, letterSpacing: -0.3, lineHeight: 1.1 },
  bandLabel: { fontWeight: 600, fontSize: 6.5, letterSpacing: 0.5, textTransform: 'uppercase' },

  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, borderBottom: `1 solid ${BORDER}` },
  photo: { width: PHOTO, height: PHOTO, marginRight: 13, alignItems: 'center', justifyContent: 'center' },
  about: { flex: 1, paddingRight: 14 },
  productTitle: { fontWeight: 600, fontSize: 10, lineHeight: 1.25, marginBottom: 3 },
  description: { color: SOFT, fontSize: 7.5, lineHeight: 1.4 },
  option: { flexDirection: 'row', alignItems: 'center', height: 15 },

  size: { width: 92, paddingRight: 6 },
  sku: { width: 78, paddingRight: 6 },
  price: { width: 52, textAlign: 'right' },

  footer: { position: 'absolute', bottom: 22, left: 36, right: 36, flexDirection: 'row', justifyContent: 'space-between', color: SOFT, fontSize: 7.5 },
})

const dollars = (amount: number) => `$${amount.toFixed(2)}`

const rowHeight = (product: CatalogProduct) => Math.max(ROW, product.options.length * 15 + 12)
const heightOf = (products: CatalogProduct[]) => BAND + products.reduce((sum, p) => sum + rowHeight(p), 0)

/**
 * Decide what goes on each page. A section shares a page only when all of it fits. Otherwise it starts
 * on a new page and is spread evenly, so there's never a page with one leftover product.
 */
function planPages(sections: CatalogSection[]): CatalogSection[][] {
  const pages: CatalogSection[][] = [[]]
  let space = PAGE_SPACE - HEADER

  for (const section of sections) {
    if (pages.at(-1)!.length && heightOf(section.products) > space) {
      pages.push([])
      space = PAGE_SPACE
    }

    let left = section.products
    while (left.length) {
      const afterThis = heightOf(left) - BAND - (space - BAND)
      const pagesNeeded = 1 + Math.max(0, Math.ceil(afterThis / (PAGE_SPACE - BAND)))
      let count = Math.ceil(left.length / pagesNeeded)
      while (count > 1 && heightOf(left.slice(0, count)) > space) count--

      const products = left.slice(0, count)
      pages.at(-1)!.push({ ...section, products })
      space -= heightOf(products) + SECTION_GAP
      left = left.slice(count)
      if (left.length) {
        pages.push([])
        space = PAGE_SPACE
      }
    }
  }
  return pages
}

/** How much taller each row can be so a page's products fill it. Kept small so short pages don't look stretched. */
function extraRowHeight(sections: CatalogSection[], space: number): number {
  const used = sections.reduce((sum, section) => sum + heightOf(section.products), SECTION_GAP * (sections.length - 1))
  const rows = sections.reduce((sum, section) => sum + section.products.length, 0)
  return Math.max(0, Math.min(12, Math.floor((space - used - 4) / rows)))
}

function Section({ section, photos, extra, first }: {
  section: CatalogSection
  photos: Map<string, CatalogPhoto>
  extra: number
  first: boolean
}) {
  const colors = SECTION_COLORS[section.slug]
  const label = [s.bandLabel, { color: colors.color }]
  return (
    <View style={{ marginTop: first ? 0 : SECTION_GAP }}>
      <View style={[s.band, { backgroundColor: colors.background }]}>
        <Text style={[s.bandTitle, { color: colors.color }]}>{section.label}</Text>
        <Text style={[...label, s.size]}>Size</Text>
        <Text style={[...label, s.sku]}>SKU</Text>
        <Text style={[...label, s.price]}>Wholesale</Text>
        <Text style={[...label, s.price]}>Retail</Text>
      </View>
      {section.products.map(product => (
        <ProductRow key={product.id} product={product} height={rowHeight(product) + extra} photo={photos.get(product.id)} />
      ))}
    </View>
  )
}

function Terms() {
  return (
    <View style={s.terms}>
      {TERMS.map(({ label, lines }, i) => (
        <View key={label} style={[s.term, { flex: lines[0].bold ? 1.3 : 1 }, i > 0 ? { borderLeft: `1 solid ${BORDER}` } : {}]}>
          <Text style={s.termLabel}>{label}</Text>
          {lines.map(({ bold, text }) => (
            <Text key={bold ?? text} style={s.termText}>
              {bold ? <><Text style={{ fontWeight: 600 }}>{bold}</Text> <Text style={{ fontStyle: 'italic' }}>{text}</Text></> : text}
            </Text>
          ))}
        </View>
      ))}
    </View>
  )
}

function ProductRow({ product, height, photo }: { product: CatalogProduct; height: number; photo?: CatalogPhoto }) {
  return (
    <View style={[s.row, { height }]} wrap={false}>
      <View style={s.photo}>
        {photo && <Image src={photo.data} style={{ width: photo.width * PHOTO, height: photo.height * PHOTO, borderRadius: 7 }} />}
      </View>
      <View style={s.about}>
        <Text style={s.productTitle}>{product.title}</Text>
        <Text style={[s.description, { maxLines: 3, textOverflow: 'ellipsis' }]}>{product.description}</Text>
      </View>
      <View>
        {product.options.map(option => (
          <View key={option.id} style={s.option}>
            <Text style={s.size}>{option.size}</Text>
            <Text style={[s.sku, { color: SOFT, fontSize: 7.5 }]}>{option.sku}</Text>
            <Text style={[s.price, { fontWeight: 600 }]}>{dollars(option.wholesale)}</Text>
            <Text style={[s.price, { color: SOFT }]}>{dollars(option.retail)}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}

export default function WholesaleCatalog({ sections, photos, logo, updated }: {
  sections: CatalogSection[]
  photos: Map<string, CatalogPhoto>
  logo: Buffer
  updated: string
}) {
  return (
    <Document title="Rocket Boogie Co. Wholesale Catalog" author="Rocket Boogie Co." language="en-US">
      {planPages(sections).map((pageSections, i) => (
        <Page key={i} size="LETTER" style={s.page}>
          {i === 0 && (
            <View style={{ height: HEADER }}>
              <View style={s.header}>
                <View>
                  <Text style={s.title}>Wholesale Catalog</Text>
                  <Text style={s.subtitle}>
                    To order, email <Link src="mailto:hello@rocketboogie.com" style={s.link}>hello@rocketboogie.com</Link>
                  </Text>
                </View>
                <Image src={logo} style={s.logo} />
              </View>
              <Terms />
            </View>
          )}

          {pageSections.map((section, n) => (
            <Section
              key={section.slug} section={section} photos={photos} first={n === 0}
              extra={extraRowHeight(pageSections, i === 0 ? PAGE_SPACE - HEADER : PAGE_SPACE)}
            />
          ))}

          <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 6, backgroundColor: ACCENT }} fixed />
          <View style={s.footer} fixed>
            <Text>Rocket Boogie Co.  |  Updated {updated}</Text>
            <Text>Prices are per item, in U.S. dollars</Text>
            <Text render={({ pageNumber, totalPages }) => `${pageNumber} of ${totalPages}`} />
          </View>
        </Page>
      ))}
    </Document>
  )
}
