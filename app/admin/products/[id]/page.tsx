import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getAdminProduct } from '@/lib/db/admin-products'
import { getAllTags, getAllTypes } from '../../actions'
import ProductForm from '../ProductForm'
import FaireDraftButton from '../FaireDraftButton'
import DeleteProductButton from '../DeleteProductButton'
import EtsyPublishButton from '../EtsyPublishButton'
import { isEtsyConnected } from '@/lib/etsy'
import { isFaireConnected } from '@/lib/faire'
import { shorten } from '@/lib/faire-text'
import { stripHtml } from '@/lib/formatting'
import { ArrowOutIcon } from '@/components/Icons'

export const metadata = { title: 'Edit Product | Admin' }

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const product = await getAdminProduct(id)
  if (!product) notFound()

  const [allTags, allTypes, etsyConnected] = await Promise.all([
    getAllTags(),
    getAllTypes(),
    isEtsyConnected().catch(() => false), // the editor should still open if this fails
  ])

  return (
    <div style={{ maxWidth: 860 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.75rem' }}>
        <Link
          href="/admin/products"
          style={{ fontSize: '0.875rem', opacity: 0.5, textDecoration: 'none', color: 'inherit' }}
          className="hover:opacity-100"
        >
          ← Products
        </Link>
        <h1
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '1.6rem',
            fontWeight: 400,
            letterSpacing: '-0.02em',
            margin: 0,
            flex: 1,
          }}
        >
          {product.title}
        </h1>
        <Link
          href={`/products/${product.handle}`}
          target="_blank"
          style={{ fontSize: '0.8rem', opacity: 0.45, textDecoration: 'none', color: 'inherit', whiteSpace: 'nowrap' }}
          className="hover:opacity-100"
        >
          View on shop <ArrowOutIcon />
        </Link>
        {isFaireConnected() && (
          <FaireDraftButton
            productId={product.id}
            linked={!!product.faire_product_id}
            hasPhotos={product.product_images.length > 0}
            suggestedText={shorten(stripHtml(product.description ?? ''))}
          />
        )}
        {etsyConnected && (
          <EtsyPublishButton productId={product.id} listingId={product.etsy_listing_id} />
        )}
      </div>

      <ProductForm
        product={product}
        variants={product.product_variants}
        images={product.product_images}
        allTags={allTags}
        allTypes={allTypes}
      />

      <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)' }}>
        <DeleteProductButton productId={product.id} />
      </div>
    </div>
  )
}
