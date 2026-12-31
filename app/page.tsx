import Link from 'next/link'
import Image from 'next/image'
import Nav from '@/components/Nav'
import ProductCard from '@/components/ProductCard'
import Testimonials from '@/components/Testimonials'
import OurStory from '@/components/OurStory'
import { listCollections, listNewestProducts, listProducts, listProductsWithTag } from '@/lib/db/products'
import { toCard } from '@/lib/cardVariants'
import SeasonalBanner, { type BannerArt } from '@/components/SeasonalBanner'
import ScrollHint from '@/components/ScrollHint'
import CollectionBanner from '@/components/CollectionBanner'
import ProductBanner from '@/components/ProductBanner'
import { bannerProductIds } from '@/lib/product-banners'
import { activeSeason, deliveryNote, illustratedBanner, storeToday } from '@/lib/seasonal-calendar'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const today = storeToday()
  const season = activeSeason(today)
  const illustrated = illustratedBanner(today, season)
  const illustratedIds = illustrated?.collection
    ? illustrated.collection.prints.map(p => p.productId)
    : illustrated ? bannerProductIds(illustrated.product) : []

  const [newest, printProducts, allProducts, dbCollections] = await Promise.all([
    listNewestProducts(8),
    listProductsWithTag('print', 8),
    listProducts(),
    listCollections(),
  ])

  // ── Seasonal room banner (lib/seasonal-calendar.ts) ──
  // The season's art, skipping any product that's been hidden or deleted.
  const seasonArt: BannerArt[] = (season?.season.art ?? []).flatMap(a => {
    const p = allProducts.find(p => p.id === a.productId)
    return p ? [{ headline: a.headline, title: p.title.replace(/ Print$/, ''), handle: p.handle, imageUrl: a.image, madeIn: a.madeIn, whiteBorder: a.whiteBorder }] : []
  })

  // ── Illustrated banner (lib/collection-banners.ts and lib/product-banners.ts) ──
  // Takes the room banner's place on its days, as long as everything in it is for sale.
  const handles = Object.fromEntries(allProducts.map(p => [p.id, p.handle]))
  const showIllustrated = illustrated && illustratedIds.every(id => handles[id])

  const collections = dbCollections.map(c => ({
    label: c.name,
    slug: c.slug,
    tags: c.tags,
    thumbnail_url: c.thumbnail_url,
  }))

  const featured = newest.map(toCard)
  const prints   = printProducts.map(toCard)

  const collectionCovers = collections.map((c) => {
    if (c.thumbnail_url) return { ...c, imageUrl: c.thumbnail_url }
    const match = allProducts.find(p => p.tags.some(t => c.tags.includes(t)) && p.product_images.length > 0)
    return { ...c, imageUrl: match?.product_images[0].url ?? null }
  })

  return (
    <>
      <Nav />
      <main>
        {/* The page's main heading, for search engines and screen readers. The banner is the
            visual headline, and it changes with the season. */}
        <h1 className="sr-only">Rocket Boogie Co. Handpainted art designed to make you smile.</h1>

        {/* ── Illustrated banner, or the seasonal room banner ── */}
        {showIllustrated ? (
          illustrated.collection
            ? <CollectionBanner banner={illustrated.collection} handles={illustratedIds.map(id => handles[id])} />
            : <ProductBanner banner={illustrated.product} handles={handles} note={illustrated.product === season?.season.banner ? deliveryNote(season!) : null} />
        ) : season && seasonArt.length > 0 && (
          <SeasonalBanner
            note={deliveryNote(season)}
            art={seasonArt}
            background={season.season.background}
          />
        )}

        <ScrollHint />

        {/* ── Collections ── */}
        <section id="collections" style={{ scrollMarginTop: 60, background: 'var(--muted)', padding: 'clamp(2.5rem, 5vw, 4rem) 1.5rem' }}>
          <div style={{ maxWidth: 1400, margin: '0 auto' }}>
            <h2
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 'clamp(1.5rem, 3vw, 2rem)',
                fontWeight: 400,
                letterSpacing: '-0.02em',
                margin: '0 0 1.75rem',
              }}
            >
              Shop by collection
            </h2>
            <div
              style={{
                display: 'flex',
                gap: '1rem',
                overflowX: 'auto',
                paddingBottom: '0.5rem',
                scrollbarWidth: 'none',
              }}
            >
              {collectionCovers.map((c) => (
                <Link
                  key={c.slug}
                  href={`/shop?collection=${c.slug}`}
                  className="group"
                  style={{
                    position: 'relative',
                    borderRadius: '1rem',
                    overflow: 'hidden',
                    textDecoration: 'none',
                    flexShrink: 0,
                    width: 160,
                    height: 160,
                    background: 'var(--border)',
                    display: 'block',
                  }}
                >
                  {c.imageUrl && (
                    <Image
                      src={c.imageUrl}
                      alt={c.label}
                      fill
                      sizes="213px"
                      className="group-hover:scale-110"
                      style={{ objectFit: 'cover', transition: 'transform 0.4s ease' }}
                    />
                  )}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(to top, rgba(0,0,0,0.55) 0%, transparent 55%)',
                    }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      bottom: '0.75rem',
                      left: 0,
                      right: 0,
                      textAlign: 'center',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: '#fff',
                      letterSpacing: '0.03em',
                    }}
                  >
                    {c.label}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ── New Arrivals ── */}
        <section style={{ padding: 'clamp(2.5rem, 5vw, 4rem) 1.5rem' }}>
          <div style={{ maxWidth: 1400, margin: '0 auto' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                marginBottom: '1.75rem',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <h2
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: 'clamp(1.5rem, 3vw, 2rem)',
                  fontWeight: 400,
                  letterSpacing: '-0.02em',
                  margin: 0,
                }}
              >
                New arrivals
              </h2>
              <Link
                href="/shop"
                style={{
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  opacity: 0.5,
                  textDecoration: 'none',
                  color: 'var(--foreground)',
                  transition: 'opacity 0.15s',
                }}
                className="hover:opacity-100"
              >
                View all →
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
              {featured.map((p) => (
                <ProductCard key={p.id} {...p} />
              ))}
            </div>
          </div>
        </section>

        {/* ── Art Prints ── */}
        {prints.length > 0 && (
          <section style={{ padding: 'clamp(2.5rem, 5vw, 4rem) 1.5rem' }}>
            <div style={{ maxWidth: 1400, margin: '0 auto' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  marginBottom: '1.5rem',
                }}
              >
                <div>
                  <h2
                    style={{
                      fontFamily: 'var(--font-serif)',
                      fontSize: 'clamp(1.5rem, 3vw, 2rem)',
                      fontWeight: 400,
                      letterSpacing: '-0.02em',
                      margin: '0 0 0.375rem',
                    }}
                  >
                    Art Prints
                  </h2>
                  <p style={{ fontSize: '0.875rem', margin: 0 }}>
                    <span style={{ opacity: 0.5 }}>Created after our original watercolor paintings.</span>
                    {' '}
                    <span style={{ color: 'var(--accent)', fontWeight: 600 }}>From $24.</span>
                  </p>
                </div>
                <Link
                  href="/shop?type=prints"
                  style={{
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    opacity: 0.5,
                    textDecoration: 'none',
                    color: 'var(--foreground)',
                    transition: 'opacity 0.15s',
                    whiteSpace: 'nowrap',
                  }}
                  className="hover:opacity-100"
                >
                  Shop all →
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
                {prints.map((p) => (
                  <ProductCard key={p.id} {...p} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── Testimonials ── */}
        <Testimonials />

        {/* ── Our story ── */}
        <OurStory />
      </main>
    </>
  )
}
