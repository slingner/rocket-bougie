// Stock counts. Setting an order's status is what changes them: the database takes its items off
// or puts them back by itself, and only the first time (the triggers at the end of d1/schema.sql).

import { all, isIn, run } from './client'

/** Put a cancelled or returned order's items back in stock. Does nothing the second time. */
export async function returnOrderToStock(orderId: string): Promise<void> {
  await run(`UPDATE orders SET stock_status = 'returned' WHERE id = ? AND stock_status = 'taken'`, [orderId])
}

type EtsyItem = { variant_id: string; quantity: number }

/** Take an Etsy order's items out of stock. Returns false, and changes nothing, if it was already handled. */
export async function takeEtsyOrder(receiptId: string, items: EtsyItem[], unmatched: string | null): Promise<boolean> {
  return (await all(
    `INSERT INTO etsy_orders (receipt_id, status, items, unmatched) VALUES (?, 'taken', ?, ?)
     ON CONFLICT DO NOTHING RETURNING receipt_id`,
    [receiptId, JSON.stringify(items), unmatched]
  )).length > 0
}

/** Put a cancelled Etsy order's items back. Returns false if there was nothing to put back. */
export async function returnEtsyOrder(receiptId: string): Promise<boolean> {
  return (await all(
    `UPDATE etsy_orders SET status = 'returned' WHERE receipt_id = ? AND status = 'taken' RETURNING receipt_id`,
    [receiptId]
  )).length > 0
}

/** The Etsy orders that were already handled. */
export async function listEtsyOrders(receiptIds: string[]): Promise<{ receipt_id: string; status: string; items: EtsyItem[] }[]> {
  const rows = await all<{ receipt_id: string; status: string; items: string }>(
    `SELECT receipt_id, status, items FROM etsy_orders WHERE ${isIn('receipt_id')}`, [JSON.stringify(receiptIds)]
  )
  return rows.map(row => ({ ...row, items: JSON.parse(row.items) }))
}

/** Etsy sales since a time that couldn't be taken off a count here. */
export function listUnmatchedEtsyOrders(since: string) {
  return all<{ receipt_id: string; unmatched: string }>(
    `SELECT receipt_id, unmatched FROM etsy_orders
     WHERE unmatched IS NOT NULL AND status = 'taken' AND created_at >= ?`,
    [since]
  )
}

export async function getProductIds(variantIds: string[]): Promise<string[]> {
  const rows = await all<{ product_id: string }>(
    `SELECT DISTINCT product_id FROM product_variants WHERE ${isIn('id')}`, [JSON.stringify(variantIds)]
  )
  return rows.map(row => row.product_id)
}
