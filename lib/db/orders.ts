// Orders, and what checkout needs to know about the products in a cart.

import { all, batch, first, insertStatement, isIn, nowIso, parseList, statement, updateRows } from './client'
import type { ShippingProfile } from '@/lib/shipping'

export type Order = {
  id: string
  order_number: number
  customer_id: string | null
  email: string
  status: string
  fulfillment_status: string | null
  stock_status: 'taken' | 'returned' | null
  stripe_payment_intent_id: string | null
  stripe_checkout_session_id: string | null
  subtotal: number
  shipping_total: number
  tax_total: number
  total: number
  shipping_name: string | null
  shipping_address1: string | null
  shipping_address2: string | null
  shipping_city: string | null
  shipping_state: string | null
  shipping_zip: string | null
  shipping_country: string | null
  tracking_number: string | null
  tracking_url: string | null
  label_url: string | null
  note: string | null
  created_at: string
}

export type OrderItem = {
  id: string
  order_id: string
  product_id: string | null
  variant_id: string | null
  title: string
  variant_title: string | null
  quantity: number
  unit_price: number
  total_price: number
  image_url: string | null
}

export type CartVariant = {
  id: string
  price: number
  option1_name: string | null
  option1_value: string | null
  option2_value: string | null
  inventory_quantity: number
  inventory_policy: string
  product: { id: string; title: string; handle: string; tags: string[]; hidden: boolean; imageUrl: string | null }
  profile: ShippingProfile | null
}

/** The options in a cart, with today's prices and stock. Ones that no longer exist are left out. */
export async function getCartVariants(variantIds: string[]): Promise<CartVariant[]> {
  const rows = await all<Omit<CartVariant, 'product' | 'profile'> & {
    product_id: string; title: string; handle: string; tags: string; hidden: number; image_url: string | null
    profile_id: string | null; profile_name: string; base_price: number; additional_price: number
  }>(
    `SELECT v.id, v.price, v.option1_name, v.option1_value, v.option2_value, v.inventory_quantity, v.inventory_policy,
       p.id AS product_id, p.title, p.handle, p.tags, p.hidden,
       (SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY i.position LIMIT 1) AS image_url,
       s.id AS profile_id, s.name AS profile_name, s.base_price, s.additional_price
     FROM product_variants v
     JOIN products p ON p.id = v.product_id
     LEFT JOIN shipping_profiles s ON s.id = v.shipping_profile_id
     WHERE ${isIn('v.id')}`,
    [JSON.stringify(variantIds)]
  )
  return rows.map(r => ({
    id: r.id,
    price: r.price,
    option1_name: r.option1_name,
    option1_value: r.option1_value,
    option2_value: r.option2_value,
    inventory_quantity: r.inventory_quantity,
    inventory_policy: r.inventory_policy,
    product: { id: r.product_id, title: r.title, handle: r.handle, tags: parseList(r.tags), hidden: !!r.hidden, imageUrl: r.image_url },
    profile: r.profile_id
      ? { id: r.profile_id, name: r.profile_name, base_price: r.base_price, additional_price: r.additional_price }
      : null,
  }))
}

type NewOrder = Omit<Order, 'id' | 'order_number' | 'created_at' | 'customer_id' | 'fulfillment_status' | 'stock_status'
  | 'tracking_number' | 'tracking_url' | 'label_url' | 'note'>

/**
 * Save a paid order and take its items out of stock, all at once. Returns null, and changes
 * nothing, if this checkout already has an order.
 */
export async function createOrder(
  order: NewOrder, items: Omit<OrderItem, 'id' | 'order_id'>[]
): Promise<{ id: string; order_number: number } | null> {
  const session = order.stripe_checkout_session_id
  if (await first(`SELECT 1 FROM orders WHERE stripe_checkout_session_id = ?`, [session])) return null

  const id = crypto.randomUUID()
  const values = Object.entries({ id, ...order })
  // If Stripe sends the same checkout twice at the same moment, the second one fails here
  // because the session is unique, and is skipped above when Stripe tries again
  await batch([
    statement(
      `INSERT INTO orders (order_number, ${values.map(([column]) => column).join(', ')})
       SELECT coalesce(max(order_number), 0) + 1, ${values.map(() => '?').join(', ')} FROM orders`,
      values.map(([, value]) => value)
    ),
    ...items.map(item => insertStatement('order_items', { id: crypto.randomUUID(), order_id: id, ...item })),
    statement(`UPDATE orders SET stock_status = 'taken' WHERE id = ?`, [id]),
  ])
  return first(`SELECT id, order_number FROM orders WHERE id = ?`, [id])
}

export async function getOrder(id: string): Promise<(Order & { order_items: OrderItem[] }) | null> {
  const order = await first<Order>(`SELECT * FROM orders WHERE id = ?`, [id])
  return order && { ...order, order_items: await listOrderItems(id) }
}

export function listOrderItems(orderId: string): Promise<OrderItem[]> {
  return all<OrderItem>(`SELECT * FROM order_items WHERE order_id = ? ORDER BY rowid`, [orderId])
}

/** Paid orders placed before a time that haven't shipped, oldest first. */
export function listUnshippedOrders(before: string): Promise<Order[]> {
  return all<Order>(
    `SELECT * FROM orders WHERE status = 'paid' AND fulfillment_status IS NOT 'fulfilled' AND created_at <= ?
     ORDER BY created_at`,
    [before]
  )
}

/** Every order, newest first. */
export function listOrders(): Promise<Order[]> {
  return all<Order>(`SELECT * FROM orders ORDER BY created_at DESC`)
}

/** Orders that were paid for, oldest first. */
export function listPaidOrders(): Promise<Order[]> {
  return all<Order>(`SELECT * FROM orders WHERE status IN ('paid', 'fulfilled') ORDER BY created_at`)
}

/** What sold the most, by title so renamed and deleted products still count. */
export function listTopProducts(limit: number) {
  return all<{ title: string; units: number; revenue: number }>(
    `SELECT i.title, sum(i.quantity) AS units, sum(i.total_price) AS revenue
     FROM order_items i JOIN orders o ON o.id = i.order_id WHERE o.status IN ('paid', 'fulfilled')
     GROUP BY i.title ORDER BY revenue DESC LIMIT ?`,
    [limit]
  )
}

export async function updateOrder(id: string, fields: Partial<Omit<Order, 'id' | 'stock_status'>>): Promise<void> {
  await updateRows('orders', { ...fields, updated_at: nowIso() }, 'id = ?', [id])
}

/** An order's items with the package each one ships in. The profile is empty when none is set. */
export async function listOrderItemsWithPackage(orderId: string) {
  return (await all<OrderItem & {
    name: string | null; pounds: number | null; length_in: number | null; width_in: number | null; height_in: number | null
    parcel_type: string | null
  }>(
    `SELECT i.*, s.name, s.pounds, s.length_in, s.width_in, s.height_in, s.parcel_type
     FROM order_items i
     LEFT JOIN product_variants v ON v.id = i.variant_id
     LEFT JOIN shipping_profiles s ON s.id = v.shipping_profile_id
     WHERE i.order_id = ? ORDER BY i.rowid`,
    [orderId]
  )).map(({ name, pounds, length_in, width_in, height_in, parcel_type, ...item }) => ({
    ...item,
    profile: name === null ? null : { name, pounds, length_in, width_in, height_in, parcel_type },
  }))
}
