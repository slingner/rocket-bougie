import { listAdminProducts, listTagCounts } from '@/lib/db/admin-products'
import TagsEditor from './TagsEditor'

export const metadata = { title: 'Tags | Admin' }

export default async function TagsPage() {
  const [tags, products] = await Promise.all([listTagCounts(), listAdminProducts()])

  return (
    <div style={{ maxWidth: 640 }}>
      <h1
        style={{
          fontFamily: 'var(--font-serif)',
          fontSize: '1.75rem',
          fontWeight: 400,
          letterSpacing: '-0.02em',
          margin: '0 0 0.375rem',
        }}
      >
        Tags
      </h1>
      <p style={{ fontSize: '0.875rem', opacity: 0.5, margin: '0 0 1.5rem' }}>
        {tags.length} tags across {products.length} products. Renaming a tag updates all products that use it.
      </p>

      <TagsEditor tags={tags} />
    </div>
  )
}
