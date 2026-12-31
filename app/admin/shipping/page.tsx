import { listAdminProducts } from '@/lib/db/admin-products'
import { listShippingProfiles } from '@/lib/db/shipping'
import ShippingManager from './ShippingManager'

export const metadata = { title: 'Shipping | Admin' }

export default async function ShippingPage() {
  const [profiles, products] = await Promise.all([listShippingProfiles(), listAdminProducts()])
  const variants = products.flatMap(({ id, title, product_type, hidden, product_variants }) =>
    product_variants.map(v => ({
      id: v.id,
      option1_name: v.option1_name,
      option1_value: v.option1_value,
      option2_name: v.option2_name,
      option2_value: v.option2_value,
      price: v.price,
      shipping_profile_id: v.shipping_profile_id,
      products: { id, title, product_type, hidden },
    }))
  )

  return (
    <div style={{ maxWidth: 860 }}>
      <h1
        style={{
          fontFamily: 'var(--font-serif)',
          fontSize: '1.75rem',
          fontWeight: 400,
          letterSpacing: '-0.02em',
          margin: '0 0 0.375rem',
        }}
      >
        Shipping
      </h1>
      <p style={{ fontSize: '0.875rem', opacity: 0.5, margin: '0 0 1.75rem' }}>
        Define shipping rate profiles and assign them to products.
      </p>

      <ShippingManager initialProfiles={profiles} initialVariants={variants} />
    </div>
  )
}
