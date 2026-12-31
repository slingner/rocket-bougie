import { listAdminProducts } from '@/lib/db/admin-products'
import InventoryEditor from './InventoryEditor'

export const metadata = { title: 'Inventory | Admin' }

export default async function InventoryPage() {
  const products = await listAdminProducts('1', [], 'p.created_at, p.rowid')
  const grouped = Object.fromEntries(products.filter(p => p.product_variants.length).map(({ id, title, product_variants }) => [id, {
    title,
    variants: product_variants.map(v => ({
      id: v.id,
      sku: v.sku,
      option1_name: v.option1_name,
      option1_value: v.option1_value,
      option2_name: v.option2_name,
      option2_value: v.option2_value,
      inventory_quantity: v.inventory_quantity,
      inventory_policy: v.inventory_policy,
    })),
  }]))

  return (
    <div>
      <h1
        style={{
          fontFamily: 'var(--font-serif)',
          fontSize: '1.75rem',
          fontWeight: 400,
          letterSpacing: '-0.02em',
          margin: '0 0 1.5rem',
        }}
      >
        Inventory
      </h1>

      <InventoryEditor grouped={grouped} />
    </div>
  )
}
