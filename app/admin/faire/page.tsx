import ListingManager from '@/components/admin/marketplace/ListingManager'
import UnlinkedProducts from '@/components/admin/marketplace/UnlinkedProducts'
import type { ListingRow, LocalProduct, Marketplace } from '@/components/admin/marketplace/ListingManager'
import { allFaireImages, isFaireConnected, listFaireProducts } from '@/lib/faire'
import type { FaireProduct } from '@/lib/faire'
import { liveVariants, unpairedPhotos, usPrice } from '@/lib/faire-sync'
import type { SiteImage } from '@/lib/faire-sync'
import { decodeEntities } from '@/lib/formatting'
import { createAdminClient } from '@/lib/supabase/server'
import FairePhotoSync from './FairePhotoSync'
import MissingFromFaire from './MissingFromFaire'
import { importFaireProduct, linkProductToFaire, pullFromFaire, syncProductToFaire } from './actions'

export const metadata = { title: 'Faire | Admin' }

// Comparing or sending photos can take longer than the default time limit
export const maxDuration = 60

const STATE_NAMES = { DRAFT: 'Draft', PUBLISHED: 'Published', UNPUBLISHED: 'Unpublished', DELETED: 'Deleted' }

const heading: React.CSSProperties = { fontFamily: 'var(--font-serif)', fontWeight: 400, fontSize: '1.5rem', margin: 0 }

const faire: Marketplace = {
  name: 'Faire',
  color: '#8A6A1F',
  priceLabel: 'Wholesale',
  pricesLabel: 'Wholesale and retail prices',
  linkEffects: [],
  importListing: importFaireProduct,
  linkProduct: linkProductToFaire,
  push: syncProductToFaire,
  pull: pullFromFaire,
}

/** Every product, a page at a time because the database returns 1,000 rows at most. */
async function getProducts() {
  const PAGE = 1000
  const products: (LocalProduct & { faire_product_id: string | null; product_images: SiteImage[] })[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await createAdminClient()
      .from('products')
      .select('id, title, faire_product_id, hidden, product_images!product_images_product_id_fkey ( id, url, position, synced_to_faire, faire_image_id )')
      .order('title')
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    products.push(...data)
    if (data.length < PAGE) return products
  }
}

function toRow(product: FaireProduct): ListingRow {
  const wholesale = liveVariants(product).flatMap(v => usPrice(v).wholesale ?? [])
  return {
    id: product.id,
    title: decodeEntities(product.name),
    url: product.lifecycle_state === 'PUBLISHED' ? `https://www.faire.com/product/${product.id}` : null,
    price: wholesale.length ? Math.min(...wholesale).toFixed(2) : null,
    thumb: [...product.images].sort((a, b) => a.sequence - b.sequence)[0]?.url ?? null,
    note: STATE_NAMES[product.lifecycle_state],
  }
}

export default async function FairePage() {
  if (!isFaireConnected()) {
    return (
      <div>
        <h1 style={{ ...heading, marginBottom: '0.5rem' }}>Faire</h1>
        <p style={{ opacity: 0.6, fontSize: '0.9rem' }}>
          Faire isn&apos;t connected. The steps for getting an access token are in docs/faire-auth.md.
        </p>
      </div>
    )
  }

  const [{ faireProducts, fetchError }, products] = await Promise.all([
    listFaireProducts().then(
      results => ({ faireProducts: results, fetchError: null }),
      (err: unknown) => ({ faireProducts: [], fetchError: err instanceof Error ? err.message : 'Failed to load products' }),
    ),
    getProducts(),
  ])

  const rows = faireProducts.map(toRow).sort((a, b) => a.title.localeCompare(b.title))
  const linkedMap: Record<string, LocalProduct> = {}
  const unlinkedProducts: LocalProduct[] = []
  for (const { id, title, faire_product_id, hidden } of products) {
    if (faire_product_id) linkedMap[faire_product_id] = { id, title, hidden }
    else unlinkedProducts.push({ id, title, hidden })
  }
  const onFaire = new Map(faireProducts.map(p => [p.id, p]))
  const linked = products.filter(p => p.faire_product_id)
  const missing = fetchError ? [] : linked.filter(p => !onFaire.has(p.faire_product_id!))
  // Products whose photos are all known to be on Faire don't need comparing
  const toCompare = linked.flatMap(p => {
    const product = onFaire.get(p.faire_product_id!)
    const count = product ? unpairedPhotos(p.product_images, allFaireImages(product)).here.length : 0
    return count ? [{ id: p.id, count }] : []
  })

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '1rem', marginBottom: '1.5rem' }}>
        <h1 style={heading}>Faire</h1>
        <span style={{ fontSize: '0.8rem', opacity: 0.5 }}>
          {rows.length} product{rows.length !== 1 ? 's' : ''}
        </span>
      </div>

      {fetchError && <p style={{ color: '#dc2626', fontSize: '0.875rem', marginBottom: '1rem' }}>{fetchError}</p>}

      <MissingFromFaire products={missing.map(({ id, title }) => ({ id, title }))} />

      {!fetchError && (
        <>
          <FairePhotoSync productIds={toCompare.map(p => p.id)} unsynced={toCompare.reduce((sum, p) => sum + p.count, 0)} />
          <ListingManager marketplace={faire} listings={rows} linkedMap={linkedMap} unlinkedProducts={unlinkedProducts} />
        </>
      )}

      <UnlinkedProducts marketplace="Faire" draftButton="Create Faire draft" products={unlinkedProducts} />
    </div>
  )
}
