// The wholesale catalog PDF. It's drawn with react-pdf, which has its own building blocks
// (View, Text, Image) and can't use the site's CSS, so the site's colors and fonts are repeated here.

/* eslint-disable jsx-a11y/alt-text -- react-pdf images don't have alt text */

import { Fragment } from 'react'
import path from 'node:path'
import { Document, Font, Image, Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import type { CatalogPhoto, CatalogProduct, CatalogSection } from '@/lib/wholesale-catalog'

const font = (file: string) => path.join(process.cwd(), 'assets/fonts', file)
Font.register({
  family: 'Sans',
  fonts: [{ src: font('instrument-sans-400.woff') }, { src: font('instrument-sans-600.woff'), fontWeight: 600 }],
})
Font.register({
  family: 'Serif',
  fonts: [{ src: font('instrument-serif-normal.woff') }, { src: font('instrument-serif-italic.woff'), fontStyle: 'italic' }],
})
Font.registerHyphenationCallback(word => [word]) // never split a word across lines

// Same as app/globals.css
const BACKGROUND = '#faf9f6'
const FOREGROUND = '#1a1a1a'
const ACCENT = '#EAA221'
const BORDER = '#e8e4de'
const SOFT = '#6f6c67'

// Same as each section's strip in components/DealBanner.tsx
const COLORS: Record<string, { background: string; color: string }> = {
  stickers: { background: '#F9B7C4', color: '#4A0F1C' },
  'sticker-packs': { background: '#CDB4F0', color: '#35184F' },
  prints: { background: '#8FD6EE', color: '#17324A' },
  'mini-prints': { background: '#FFD648', color: '#1D3F8F' },
  cards: { background: '#17806A', color: '#FFF4DC' },
  more: { background: '#FF7F6B', color: '#0A2F72' },
}

export const FAIRE_URL = 'https://rocketboogieco.faire.com'

const PHOTO = 60

const s = StyleSheet.create({
  page: { backgroundColor: BACKGROUND, color: FOREGROUND, fontFamily: 'Sans', fontSize: 8.5, paddingTop: 34, paddingBottom: 50, paddingHorizontal: 36 },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  title: { fontFamily: 'Serif', fontSize: 42, letterSpacing: -0.8, lineHeight: 1 },
  subtitle: { color: SOFT, fontSize: 9.5, marginTop: 8 },
  logo: { width: 118 },

  terms: { flexDirection: 'row', backgroundColor: '#ffffff', border: `1 solid ${BORDER}`, borderRadius: 10, marginBottom: 20 },
  term: { flex: 1, paddingVertical: 11, paddingHorizontal: 14 },
  termLabel: { fontWeight: 600, fontSize: 7, letterSpacing: 0.6, textTransform: 'uppercase', color: '#8a6415', marginBottom: 4 },
  termText: { fontSize: 8.5, lineHeight: 1.45 },
  link: { color: FOREGROUND, textDecoration: 'none' },

  section: { marginBottom: 20 },
  band: { flexDirection: 'row', alignItems: 'center', borderRadius: 9, paddingVertical: 6, paddingHorizontal: 12, marginBottom: 3 },
  bandTitle: { flex: 1, fontFamily: 'Serif', fontStyle: 'italic', fontSize: 19, letterSpacing: -0.3, lineHeight: 1.1 },
  bandLabel: { fontWeight: 600, fontSize: 6.5, letterSpacing: 0.5, textTransform: 'uppercase' },

  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, paddingHorizontal: 12, borderBottom: `1 solid ${BORDER}` },
  photo: { width: PHOTO, height: PHOTO, marginRight: 13, alignItems: 'center', justifyContent: 'center' },
  about: { flex: 1, paddingRight: 14 },
  productTitle: { fontWeight: 600, fontSize: 10, lineHeight: 1.25, marginBottom: 3 },
  description: { color: SOFT, fontSize: 7.5, lineHeight: 1.4 },
  option: { flexDirection: 'row', alignItems: 'center', paddingVertical: 2.5 },

  size: { width: 92, paddingRight: 6 },
  sku: { width: 78, paddingRight: 6 },
  price: { width: 52, textAlign: 'right' },

  footer: { position: 'absolute', bottom: 22, left: 36, right: 36, flexDirection: 'row', justifyContent: 'space-between', color: SOFT, fontSize: 7.5 },
})

const dollars = (amount: number) => `$${amount.toFixed(2)}`

function Terms() {
  return (
    <View style={s.terms}>
      <View style={s.term}>
        <Text style={s.termLabel}>How to order</Text>
        <Text style={s.termText}>Place orders in our Faire shop at</Text>
        <Link src={FAIRE_URL} style={s.link}><Text style={{ fontWeight: 600 }}>rocketboogieco.faire.com</Text></Link>
      </View>
      <View style={[s.term, { borderLeft: `1 solid ${BORDER}` }]}>
        <Text style={s.termLabel}>Questions</Text>
        <Text style={s.termText}>Email us any time at</Text>
        <Link src="mailto:hello@rocketboogie.com" style={s.link}><Text style={{ fontWeight: 600 }}>hello@rocketboogie.com</Text></Link>
      </View>
      <View style={[s.term, { borderLeft: `1 solid ${BORDER}` }]}>
        <Text style={s.termLabel}>Prices</Text>
        <Text style={s.termText}>All prices are in U.S. dollars. Retail is the price we suggest.</Text>
      </View>
    </View>
  )
}

function ProductRow({ product, photo }: { product: CatalogProduct; photo?: CatalogPhoto }) {
  return (
    <View style={s.row} wrap={false}>
      <View style={s.photo}>
        {photo && <Image src={photo.data} style={{ width: photo.width * PHOTO, height: photo.height * PHOTO, borderRadius: 7 }} />}
      </View>
      <View style={s.about}>
        <Text style={s.productTitle}>{product.title}</Text>
        <Text style={s.description}>{product.description}</Text>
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

export default function WholesaleCatalog({ sections, photos, logo, rocket, updated }: {
  sections: CatalogSection[]
  photos: Map<string, CatalogPhoto>
  logo: Buffer
  rocket: Buffer
  updated: string
}) {
  return (
    <Document title="Rocket Boogie Co. Wholesale Catalog" author="Rocket Boogie Co." language="en-US">
      <Page size="LETTER" style={s.page}>
        <View style={s.header}>
          <View>
            <Text style={s.title}>Wholesale Catalog</Text>
            <Text style={s.subtitle}>{sections.map(section => section.label).join(', ')}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Image src={rocket} style={{ height: 62, marginRight: 10, objectFit: 'contain' }} />
            <Image src={logo} style={s.logo} />
          </View>
        </View>
        <Terms />

        {sections.map(section => {
          const colors = COLORS[section.slug]
          const label = [s.bandLabel, { color: colors.color }]
          return (
            <Fragment key={section.slug}>
              {/* Starts the section on the next page if its first product won't fit on this one */}
              <View style={{ height: 1 }} minPresenceAhead={135} />
              <View style={s.section}>
                {/* "fixed" repeats the strip at the top of each page the section runs onto */}
                <View style={[s.band, { backgroundColor: colors.background }]} fixed>
                  <Text style={[s.bandTitle, { color: colors.color }]}>{section.label}</Text>
                  <Text style={[...label, s.size]}>Size</Text>
                  <Text style={[...label, s.sku]}>SKU</Text>
                  <Text style={[...label, s.price]}>Wholesale</Text>
                  <Text style={[...label, s.price]}>Retail</Text>
                </View>
                {section.products.map(product => (
                  <ProductRow key={product.id} product={product} photo={photos.get(product.id)} />
                ))}
              </View>
            </Fragment>
          )
        })}

        <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 6, backgroundColor: ACCENT }} fixed />
        <View style={s.footer} fixed>
          <Text>Rocket Boogie Co.  |  Updated {updated}</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}
