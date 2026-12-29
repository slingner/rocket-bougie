import { isEtsyConnected, getActiveListings } from '@/lib/etsy'
import { isPhotoSyncOn } from '@/lib/etsy-photos'
import { getStockSyncTimes, getUnmatchedSales } from '@/lib/etsy-stock'
import { etsyPriceToDecimal } from '@/lib/etsy-utils'
import { decodeEntities } from '@/lib/formatting'
import { createAdminClient } from '@/lib/supabase/server'
import ListingManager from '@/components/admin/marketplace/ListingManager'
import UnlinkedProducts from '@/components/admin/marketplace/UnlinkedProducts'
import type { ListingRow, LocalProduct, Marketplace } from '@/components/admin/marketplace/ListingManager'
import { importEtsyListing, linkProductToEtsyListing, pullFromEtsy, syncProductToEtsy } from './actions'
import EtsyPhotoSync from './EtsyPhotoSync'
import EtsyStockSync from './EtsyStockSync'

export const metadata = { title: 'Etsy | Admin' }

// Copying photos or updating every listing's stock can take longer than the default time limit
export const maxDuration = 60

/** Every product, a page at a time because the database returns 1,000 rows at most. */
async function getProducts() {
  const PAGE = 1000
  const products: (LocalProduct & {
    etsy_listing_id: string | null; etsy_stock_problem: string | null; etsy_photo_problem: string | null; etsy_paused: boolean
  })[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await createAdminClient()
      .from('products')
      .select('id, title, etsy_listing_id, hidden, etsy_stock_problem, etsy_photo_problem, etsy_paused')
      .order('title')
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    products.push(...data)
    if (data.length < PAGE) return products
  }
}

export default async function EtsyPage({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; error?: string }>
}) {
  const params = await searchParams
  const connected = await isEtsyConnected()

  if (!connected) {
    return (
      <div>
        <h1 style={{ fontFamily: 'var(--font-serif)', fontWeight: 400, fontSize: '1.5rem', marginBottom: '0.5rem' }}>
          Etsy
        </h1>
        <p style={{ opacity: 0.6, marginBottom: '2rem', fontSize: '0.9rem' }}>
          Connect your Etsy shop to browse listings, import products, and push changes back to Etsy.
        </p>
        {params.error && (
          <p style={{ color: '#dc2626', marginBottom: '1rem', fontSize: '0.875rem' }}>
            Etsy didn&apos;t connect: {params.error.replace(/_/g, ' ')}. Please try again.
          </p>
        )}
        <a
          href="/api/etsy/connect"
          style={{
            display: 'inline-block',
            padding: '0.625rem 1.25rem',
            background: '#F1641E',
            color: '#fff',
            borderRadius: 6,
            textDecoration: 'none',
            fontSize: '0.875rem',
            fontWeight: 500,
          }}
        >
          Connect Etsy Shop
        </a>
        <p style={{ marginTop: '1rem', fontSize: '0.8rem', opacity: 0.5 }}>
          You&apos;ll be redirected to Etsy to authorize access to your listings.
        </p>
      </div>
    )
  }

  const [{ listings, fetchError }, products, syncTimes, unmatchedSales, photoSyncOn] = await Promise.all([
    getActiveListings().then(
      results => ({ listings: results, fetchError: null }),
      (err: unknown) => ({ listings: [], fetchError: err instanceof Error ? err.message : 'Failed to load listings' }),
    ),
    getProducts(),
    getStockSyncTimes(),
    getUnmatchedSales(),
    isPhotoSyncOn(),
  ])

  // Send the browser only what the table shows
  const rows: ListingRow[] = listings.map(listing => ({
    id: String(listing.listing_id),
    title: decodeEntities(listing.title),
    url: listing.url,
    price: etsyPriceToDecimal(listing.price).toFixed(2),
    thumb: listing.images?.[0]?.url_570xN ?? null,
  }))
  const linkedMap: Record<string, LocalProduct> = {}
  const unlinkedProducts: LocalProduct[] = []
  for (const { id, title, etsy_listing_id, hidden } of products) {
    if (etsy_listing_id) linkedMap[etsy_listing_id] = { id, title, hidden }
    else unlinkedProducts.push({ id, title, hidden })
  }

  const etsy: Marketplace = {
    name: 'Etsy',
    color: '#F1641E',
    priceLabel: 'Price',
    pricesLabel: 'Prices',
    linkEffects: [
      ...(syncTimes.started ? ['Its stock counts here will replace the ones on this Etsy listing.'] : []),
      ...(photoSyncOn ? ['Photos this listing is missing will be copied from here to Etsy.'] : []),
    ],
    importListing: importEtsyListing,
    linkProduct: linkProductToEtsyListing,
    push: syncProductToEtsy,
    pull: pullFromEtsy,
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '1rem', marginBottom: '1.5rem' }}>
        <h1 style={{ fontFamily: 'var(--font-serif)', fontWeight: 400, fontSize: '1.5rem', margin: 0 }}>
          Etsy
        </h1>
        <span style={{ fontSize: '0.8rem', opacity: 0.5 }}>
          {listings.length} active listing{listings.length !== 1 ? 's' : ''}
        </span>
        <a
          href="/api/etsy/connect"
          style={{ marginLeft: 'auto', fontSize: '0.75rem', opacity: 0.45, textDecoration: 'none', color: 'inherit' }}
        >
          Reconnect
        </a>
      </div>

      {params.connected === '1' && (
        <p style={{ color: '#166534', fontSize: '0.875rem', marginBottom: '1rem' }}>
          Etsy connected successfully.
        </p>
      )}

      {fetchError && (
        <p style={{ color: '#dc2626', fontSize: '0.875rem', marginBottom: '1rem' }}>
          {fetchError}
        </p>
      )}

      {params.error && (
        <p style={{ color: '#dc2626', fontSize: '0.875rem', marginBottom: '1rem' }}>
          Etsy didn&apos;t reconnect: {params.error.replace(/_/g, ' ')}. Please try again.
        </p>
      )}

      <EtsyStockSync
        on={!!syncTimes.started}
        lastChecked={syncTimes.checked}
        problems={products.flatMap(p => (p.etsy_stock_problem ? [{ id: p.id, title: p.title, text: p.etsy_stock_problem }] : []))}
        paused={products.filter(p => p.etsy_paused).map(({ id, title }) => ({ id, title }))}
        unmatchedSales={unmatchedSales}
      />
      <EtsyPhotoSync
        on={photoSyncOn}
        linkedIds={products.filter(p => p.etsy_listing_id).map(p => p.id)}
        problems={products.flatMap(p => (p.etsy_photo_problem ? [{ id: p.id, title: p.title, text: p.etsy_photo_problem }] : []))}
      />

      {!fetchError && (
        <ListingManager marketplace={etsy} listings={rows} linkedMap={linkedMap} unlinkedProducts={unlinkedProducts} />
      )}

      <UnlinkedProducts marketplace="Etsy" draftButton="Publish to Etsy" products={unlinkedProducts} />
    </div>
  )
}
