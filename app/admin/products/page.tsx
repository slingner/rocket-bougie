import { redirect } from 'next/navigation'
import { listAdminProducts } from '@/lib/db/admin-products'
import { contains, type Param } from '@/lib/db/client'
import { getAllTypes, getAllTags, createBlankProduct } from '../actions'
import ProductFilters from './ProductFilters'
import ProductSearch from './ProductSearch'
import Pagination from './Pagination'
import ProductTable from './ProductTable'

const PAGE_SIZE = 25

export const metadata = { title: 'Products | Admin' }

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; tag?: string; hidden?: string; sort?: string; search?: string; page?: string }>
}) {
  const params = await searchParams

  const isPriceSort = params.sort === 'price-asc' || params.sort === 'price-desc'

  const conditions: [string, ...Param[]][] = []
  if (params.hidden === 'yes') conditions.push(['p.hidden = 1'])
  else if (params.hidden === 'no') conditions.push(['p.hidden = 0'])
  if (params.type) conditions.push(['p.product_type = ?', params.type])
  if (params.tag) conditions.push(['EXISTS (SELECT 1 FROM json_each(p.tags) WHERE value = ?)', params.tag])
  if (params.search) conditions.push([`p.title LIKE ? ESCAPE '\\'`, contains(params.search)])

  // Every match is loaded, not just this page, so the bulk edit bar can select them all
  const sorted = await listAdminProducts(
    conditions.map(([sql]) => sql).join(' AND ') || '1',
    conditions.flatMap(([, ...values]) => values)
  )
  if (isPriceSort) {
    const lowest = (p: (typeof sorted)[number]) => Math.min(...p.product_variants.map(v => v.price), Infinity)
    sorted.sort((a, b) => params.sort === 'price-asc' ? lowest(a) - lowest(b) : lowest(b) - lowest(a))
  }

  // Hiding or deleting the last products on a page leaves it empty, so stay within the pages there are
  const totalPages = Math.ceil(sorted.length / PAGE_SIZE)
  const page = Math.min(Math.max(1, Number(params.page) || 1), Math.max(1, totalPages))
  const pageProducts = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    .map(({ id, title, product_type, tags, hidden, product_variants, product_images }) => ({
      id, title, product_type, tags, hidden,
      product_variants: product_variants.map(({ price }) => ({ price })),
      product_images: product_images.map(({ url, position }) => ({ url, position })),
    }))

  // Fetch all types/tags across all products (not just current page) for filter dropdowns
  const [allTypes, allTags] = await Promise.all([getAllTypes(), getAllTags()])

  // filterParams for pagination — everything except page
  const filterParams: Record<string, string> = {}
  if (params.type) filterParams.type = params.type
  if (params.tag) filterParams.tag = params.tag
  if (params.hidden) filterParams.hidden = params.hidden
  if (params.sort) filterParams.sort = params.sort
  if (params.search) filterParams.search = params.search

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <h1
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '1.75rem',
            fontWeight: 400,
            letterSpacing: '-0.02em',
            margin: 0,
          }}
        >
          Products
          <span style={{ fontSize: '0.9rem', fontFamily: 'var(--font-sans)', opacity: 0.4, marginLeft: '0.5rem', fontWeight: 400 }}>
            ({sorted.length})
          </span>
        </h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <form action={async () => {
            'use server'
            const id = await createBlankProduct()
            redirect(`/admin/products/${id}`)
          }}>
            <button
              type="submit"
              style={{
                background: 'var(--foreground)',
                color: 'var(--background)',
                padding: '0.55rem 1.25rem',
                borderRadius: '0.5rem',
                fontSize: '0.875rem',
                fontWeight: 600,
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              + New product
            </button>
          </form>
        </div>
      </div>

      {/* Search + Filters */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
        <ProductSearch currentSearch={params.search} filterParams={filterParams} />
      </div>
      <ProductFilters
        allTypes={allTypes}
        allTags={allTags}
        currentType={params.type}
        currentTag={params.tag}
        currentHidden={params.hidden}
        currentSort={params.sort}
        currentSearch={params.search}
      />

      {/* A new filter starts a new selection */}
      <ProductTable
        key={new URLSearchParams(filterParams).toString()}
        products={pageProducts}
        matching={sorted.map(p => ({ id: p.id, tags: p.tags, variantCount: p.product_variants.length }))}
        allTags={allTags}
        allTypes={allTypes}
      />
      <Pagination page={page} totalPages={totalPages} filterParams={filterParams} />
    </div>
  )
}
