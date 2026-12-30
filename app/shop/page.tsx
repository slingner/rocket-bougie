import Link from 'next/link'
import { permanentRedirect } from 'next/navigation'
import Nav from '@/components/Nav'
import ProductGrid from '@/components/ProductGrid'
import ProductCard from '@/components/ProductCard'
import DealBanner from '@/components/DealBanner'
import StickerClubPromo from '@/components/StickerClubPromo'
import { STICKER_CLUB_ENABLED } from '@/lib/features'
import ShopControls from '@/components/ShopControls'
import { getActiveDiscountRules } from '@/lib/discount-actions'
import { advertisedDealsActive } from '@/lib/discounts'
import { getShopCollections, getShopProducts, getShopSection, shopSections } from '@/lib/shop-products'

const typeTagMap: Record<string, string[]> = {
  stickers: ['sticker'],
  prints: ['print'],
  'mini-prints': ['mini-print'],
  cards: ['greeting-card'],
}

const cardCategories = [
  { label: 'All Cards', slug: null },
  { label: 'Birthday', slug: 'birthday' },
  { label: 'Celebration', slug: 'celebration' },
  { label: 'Encouragement', slug: 'encouragement' },
  { label: 'Love', slug: 'love' },
  { label: 'Moms & Dads', slug: 'moms-and-dads' },
  { label: 'Sympathy', slug: 'sympathy' },
  { label: 'Thank You', slug: 'thank-you' },
  { label: 'Fun', slug: 'fun' },
]

interface SearchParams {
  collection?: string
  type?: string
  cardCategory?: string
  sort?: string
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params        = await searchParams
  const activeType    = params.type ?? null
  const activeSort    = params.sort ?? 'newest'
  const activeCollection = params.collection ?? null
  const activeCardCategory = params.cardCategory ?? null

  // Sticker packs used to have their own page. Keep old links and search results working.
  if (activeType === 'sticker-packs') {
    permanentRedirect(`/shop?${new URLSearchParams({ ...params, type: 'stickers' })}`)
  }

  const dbCollections = await getShopCollections()
  const collectionTagMap = Object.fromEntries(
    dbCollections.map(c => [c.slug, c.tags as string[]])
  )
  const collectionMetaMap = Object.fromEntries(
    dbCollections.map(c => [c.slug, { name: c.name as string, title_uppercase: c.title_uppercase as boolean, description: c.description as string | null }])
  )

  // ── SECTIONS VIEW (no type filter) ──────────────────────────────────────────
  if (!activeType && !activeCollection) {
    const sectionResults = await Promise.all(
      shopSections.map(async (section) => ({ ...section, products: await getShopSection(section.tags) }))
    )

    return (
      <>
        <Nav />
        <main style={{ maxWidth: 1400, margin: '0 auto', padding: '2rem 1.5rem 5rem' }}>
          <div style={{ marginBottom: '2rem' }}>
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 400, margin: '0 0 0.25rem', letterSpacing: '-0.02em' }}>
              Shop All
            </h1>
            <p style={{ opacity: 0.4, fontSize: '0.875rem', margin: 0 }}>
              Stickers, prints, cards &amp; more
            </p>
          </div>

          <ShopControls activeType={null} activeSort={activeSort} activeCollection={null} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4rem' }}>
            {sectionResults.map((section, s) => (
              <section key={section.slug}>
                {/* Section header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: '1.5rem' }}>
                  <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.75rem', fontStyle: 'italic', fontWeight: 400, margin: 0, whiteSpace: 'nowrap', letterSpacing: '-0.02em' }}>
                    {section.label}
                  </h2>
                  <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                  <Link
                    href={`/shop?type=${section.slug}`}
                    style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--foreground)', textDecoration: 'none', opacity: 0.35, whiteSpace: 'nowrap', textTransform: 'uppercase', letterSpacing: '0.07em' }}
                    className="hover:opacity-100 transition-opacity"
                  >
                    View all →
                  </Link>
                </div>

                {/* 4-up grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
                  {section.products.map((p, i) => (
                    <ProductCard key={p.id} {...p} priority={s === 0 && i < 4} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </main>
      </>
    )
  }

  // ── FILTERED VIEW (type or collection selected) ──────────────────────────────
  const { products: displayProducts, totalCount } = await getShopProducts({
    collectionTags: activeCollection ? collectionTagMap[activeCollection] : undefined,
    typeTags: activeType ? typeTagMap[activeType] : undefined,
    cardCategory: activeType === 'cards' ? (activeCardCategory ?? undefined) : undefined,
    sort: activeSort,
  }, 1)
  // The Stickers page starts with the packs, then the single stickers
  const { products: packs } = activeType === 'stickers'
    ? await getShopProducts({
        collectionTags: activeCollection ? collectionTagMap[activeCollection] : undefined,
        typeTags: ['sticker-pack'],
        sort: activeSort,
      }, 1)
    : { products: [] }
  const productCount = totalCount + packs.length
  const showCardSidebar = activeType === 'cards'
  const deal =
    activeType === 'stickers' || activeType === 'mini-prints' ? activeType
    : (activeType === 'prints' || activeType === 'cards') && advertisedDealsActive(activeType, await getActiveDiscountRules()) ? activeType
    : null

  const activeCollectionMeta = activeCollection ? (collectionMetaMap[activeCollection] ?? null) : null
  const typeTitleMap: Record<string, string> = {
    stickers: 'Stickers', prints: 'Prints', 'mini-prints': 'Mini Prints', cards: 'Greeting Cards',
  }
  const pageTitle = activeCollection
    ? (activeCollectionMeta?.name ?? activeCollection)
    : activeType ? (typeTitleMap[activeType] ?? activeType)
    : 'All Products'
  const pageTitleUppercase = activeCollectionMeta?.title_uppercase ?? false
  const activeCardCategoryLabel = cardCategories.find(c => c.slug === activeCardCategory)?.label

  return (
    <>
      <Nav />
      <main style={{ maxWidth: 1400, margin: '0 auto', padding: '2rem 1.5rem 4rem' }}>

        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{
            fontFamily: 'var(--font-serif)',
            fontSize: 'clamp(2rem, 4vw, 3rem)',
            fontWeight: 400,
            margin: 0,
            letterSpacing: pageTitleUppercase ? '0.06em' : '-0.02em',
            textTransform: pageTitleUppercase ? 'uppercase' : 'none',
          }}>
            {activeCardCategoryLabel && activeCardCategoryLabel !== 'All Cards'
              ? `${activeCardCategoryLabel} Cards`
              : pageTitle}
          </h1>
          {activeCollectionMeta?.description && (
            <p style={{ fontSize: '0.95rem', lineHeight: 1.7, opacity: 0.6, margin: '0.5rem 0 0', maxWidth: 600 }}>
              {activeCollectionMeta.description}
            </p>
          )}
          {activeType === 'mini-prints' ? (
            <p style={{ fontSize: '0.875rem', margin: '0.5rem 0 0' }}>
              <span style={{ opacity: 0.4 }}>{productCount} product{productCount !== 1 ? 's' : ''}</span>
            </p>
          ) : (
            <p style={{ opacity: 0.5, fontSize: '0.875rem', margin: '0.5rem 0 0' }}>
              {productCount} product{productCount !== 1 ? 's' : ''}
            </p>
          )}
        </div>

        <ShopControls activeType={activeType} activeSort={activeSort} activeCollection={activeCollection} />

        {packs.length > 0 && (
          <div style={{ marginBottom: '4rem' }}>
            <DealBanner deal="sticker-packs" />
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
              {packs.map((p, i) => <ProductCard key={p.id} {...p} priority={i < 4} />)}
            </div>
          </div>
        )}

        {/* Deal banners */}
        {deal && <DealBanner deal={deal} />}

        {/* Content — sidebar + grid */}
        <div className={showCardSidebar ? 'shop-grid-with-sidebar' : undefined} style={{
          display: 'grid',
          gridTemplateColumns: showCardSidebar ? '168px 1fr' : '1fr',
          gap: showCardSidebar ? '3rem' : 0,
          alignItems: 'start',
        }}>
          <style>{`
            @media (max-width: 767px) {
              .shop-grid-with-sidebar { grid-template-columns: 1fr !important; }
              .shop-grid-with-sidebar .card-category-sidebar { display: none; }
            }
          `}</style>

          {showCardSidebar && (
            <nav className="card-category-sidebar" aria-label="Card categories" style={{ position: 'sticky', top: '5rem' }}>
              <p style={{ fontSize: '0.68rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0.35, margin: '0 0 0.75rem' }}>
                Category
              </p>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '0.125rem' }}>
                {cardCategories.map((cat) => {
                  const isActive = cat.slug === activeCardCategory || (cat.slug === null && !activeCardCategory)
                  const href = cat.slug ? `/shop?type=cards&cardCategory=${cat.slug}` : '/shop?type=cards'
                  return (
                    <li key={cat.slug ?? 'all'}>
                      <Link href={href} style={{ display: 'block', padding: '0.4rem 0.625rem', borderRadius: '0.5rem', fontSize: '0.875rem', fontWeight: isActive ? 600 : 400, color: 'var(--foreground)', textDecoration: 'none', opacity: isActive ? 1 : 0.5, background: isActive ? 'var(--muted)' : 'transparent', transition: 'opacity 0.1s, background 0.1s' }}>
                        {cat.label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </nav>
          )}

          {productCount === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 0', opacity: 0.4 }}>
              <p>No products found.</p>
            </div>
          ) : (
            <ProductGrid
              key={`${activeCollection}-${activeType}-${activeCardCategory}-${activeSort}`}
              initialProducts={displayProducts}
              totalCount={totalCount}
              filterParams={{
                collectionTags: activeCollection ? collectionTagMap[activeCollection] : undefined,
                typeTags: activeType ? typeTagMap[activeType] : undefined,
                cardCategory: activeType === 'cards' ? (activeCardCategory ?? undefined) : undefined,
                sort: activeSort,
              }}
              columns={showCardSidebar ? 'three' : 'four'}
            >
              {STICKER_CLUB_ENABLED && activeType === 'stickers' && (
                <div style={{ marginTop: '3rem' }}>
                  <StickerClubPromo />
                </div>
              )}
            </ProductGrid>
          )}
        </div>
      </main>
    </>
  )
}
