// Customer accounts, sign-in sessions and emailed sign-in links.

import { all, first, run, nowIso } from './client'
import type { Order, OrderItem } from './orders'

export type Customer = {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  google_sub: string | null
}

const CUSTOMER_COLUMNS = `c.id, c.email, c.first_name, c.last_name, c.google_sub`

/**
 * The customer for a verified email address, created if they're new. Any
 * earlier guest orders placed with the same email are attached to the account.
 */
export async function findOrCreateCustomer(
  email: string,
  profile: { googleSub?: string; firstName?: string | null; lastName?: string | null } = {}
): Promise<Customer> {
  email = email.toLowerCase().trim()

  let customer = await first<Customer>(`SELECT ${CUSTOMER_COLUMNS} FROM customers c WHERE c.email = ?`, [email])

  if (!customer) {
    const id = crypto.randomUUID()
    await run(
      `INSERT INTO customers (id, email, first_name, last_name, google_sub) VALUES (?, ?, ?, ?, ?)`,
      [id, email, profile.firstName ?? null, profile.lastName ?? null, profile.googleSub ?? null]
    )
    customer = {
      id, email,
      first_name: profile.firstName ?? null,
      last_name: profile.lastName ?? null,
      google_sub: profile.googleSub ?? null,
    }
  } else if (profile.googleSub && !customer.google_sub) {
    await run(`UPDATE customers SET google_sub = ?, updated_at = ? WHERE id = ?`, [profile.googleSub, nowIso(), customer.id])
  }

  // Link orders placed as a guest with this email
  await run(`UPDATE orders SET customer_id = ? WHERE email = ? AND customer_id IS NULL`, [customer.id, email])

  return customer
}

// ── Sessions ────────────────────────────────────────────────────────────────

export async function insertSession(tokenHash: string, customerId: string, expiresAt: string) {
  // Tidy up expired sessions while we're here
  await run(`DELETE FROM sessions WHERE expires_at < ?`, [nowIso()])
  await run(`INSERT INTO sessions (token_hash, customer_id, expires_at) VALUES (?, ?, ?)`, [tokenHash, customerId, expiresAt])
}

export async function getCustomerBySession(tokenHash: string): Promise<Customer | null> {
  return first<Customer>(
    `SELECT ${CUSTOMER_COLUMNS} FROM sessions s JOIN customers c ON c.id = s.customer_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
    [tokenHash, nowIso()]
  )
}

export async function deleteSession(tokenHash: string) {
  await run(`DELETE FROM sessions WHERE token_hash = ?`, [tokenHash])
}

// ── Emailed sign-in links ───────────────────────────────────────────────────

export async function countRecentLoginTokens(email: string, sinceIso: string): Promise<number> {
  const row = await first<{ n: number }>(
    `SELECT count(*) AS n FROM login_tokens WHERE email = ? AND created_at > ?`,
    [email, sinceIso]
  )
  return row?.n ?? 0
}

export async function insertLoginToken(tokenHash: string, email: string, expiresAt: string) {
  // Tidy up expired links while we're here
  await run(`DELETE FROM login_tokens WHERE expires_at < ?`, [nowIso()])
  await run(`INSERT INTO login_tokens (token_hash, email, expires_at) VALUES (?, ?, ?)`, [tokenHash, email, expiresAt])
}

/** Use up a sign-in link. Returns its email, or null if the link is unknown, expired or already used. */
export async function consumeLoginToken(tokenHash: string): Promise<string | null> {
  const row = await first<{ email: string }>(
    `DELETE FROM login_tokens WHERE token_hash = ? AND expires_at > ? RETURNING email`,
    [tokenHash, nowIso()]
  )
  return row?.email ?? null
}

// ── A customer's own orders ─────────────────────────────────────────────────
// These replace the row-level security rules: every query is limited to the
// signed-in customer's id or email.

export async function listOrdersForCustomer(customer: Customer) {
  return all<Pick<Order, 'id' | 'order_number' | 'created_at' | 'status' | 'fulfillment_status' | 'total'> & { item_count: number }>(
    `SELECT o.id, o.order_number, o.created_at, o.status, o.fulfillment_status, o.total,
            (SELECT count(*) FROM order_items i WHERE i.order_id = o.id) AS item_count
     FROM orders o WHERE o.customer_id = ? OR o.email = ?
     ORDER BY o.created_at DESC`,
    [customer.id, customer.email]
  )
}

/** One order with its items, only if it belongs to this customer. */
export async function getOrderForCustomer(orderId: string, customer: Customer) {
  const order = await first<Order>(
    `SELECT * FROM orders WHERE id = ? AND (customer_id = ? OR email = ?)`,
    [orderId, customer.id, customer.email]
  )
  if (!order) return null
  const order_items = await all<OrderItem>(`SELECT * FROM order_items WHERE order_id = ? ORDER BY rowid`, [orderId])
  return { ...order, order_items }
}
