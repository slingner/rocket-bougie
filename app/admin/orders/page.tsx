import { listOrders } from '@/lib/db/orders'
import OrdersTable from './OrdersTable'

export const metadata = { title: 'Orders | Admin' }

export default async function OrdersPage() {
  const orders = (await listOrders()).map(({ id, order_number, email, created_at, status, fulfillment_status, total }) => (
    { id, order_number, email, created_at, status, fulfillment_status, total }
  ))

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
        Orders
      </h1>
      <OrdersTable orders={orders} />
    </div>
  )
}
