// Keeps stock the same here and on Etsy (server only). The site's count is the main one:
// Etsy orders are taken off it first, and then it replaces the count on the linked listing.

import {
  getListingInventory, getReceipt, getReceiptsChangedSince, updateListing, updateListingInventory, EtsyError,
} from './etsy'
import { findVariant, inventoryWithSiteStock } from './etsy-utils'
import type { EtsyReceipt, SiteVariant, StockPlan } from './etsy-utils'
import { revalidateStorefrontFromRoute } from './revalidate'
import { createAdminClient } from './supabase/server'

export const SITE_VARIANT_COLUMNS = `id, sku, option1_name, option1_value, option2_name, option2_value,
  option3_name, option3_value, price, inventory_quantity, inventory_policy`

const SECONDS_PER_DAY = 86_400
// Listings updated at the same time, to stay under Etsy's per-second limit
const AT_ONCE = 3

const messageFrom = (err: unknown) => (err instanceof Error ? err.message : 'Unknown error')
const now = () => Math.floor(Date.now() / 1000)

// ---- On or off ---------------------------------------------------

// Times in seconds. Orders placed on Etsy before the start were already in the counts.
const STARTED = 'etsy_stock_sync_started'
const CHECKED = 'etsy_orders_checked'

export async function getStockSyncTimes(): Promise<{ started: number | null; checked: number | null }> {
  const { data, error } = await createAdminClient().from('app_settings').select('key, value').in('key', [STARTED, CHECKED])
  if (error) throw new Error(`Could not read the stock sync settings: ${error.message}`)
  const time = (key: string) => Number(data.find(row => row.key === key)?.value) || null
  return { started: time(STARTED), checked: time(CHECKED) }
}

async function saveTime(key: string, time: number) {
  const { error } = await createAdminClient().from('app_settings')
    .upsert({ key, value: String(time), updated_at: new Date().toISOString() })
  if (error) throw new Error(`Could not save the stock sync settings: ${error.message}`)
}

export async function startStockSync() {
  await readOrders(now())
  await saveTime(CHECKED, now())
  await saveTime(STARTED, now())
}

export async function stopStockSync() {
  const { error } = await createAdminClient().from('app_settings').delete().in('key', [STARTED, CHECKED])
  if (error) throw new Error(error.message)
}

// ---- Etsy orders -------------------------------------------------

async function readOrders(since: number): Promise<EtsyReceipt[]> {
  try {
    return await getReceiptsChangedSince(since)
  } catch (err) {
    if (err instanceof EtsyError && err.status === 403) {
      throw new Error(`Etsy hasn't allowed this site to see orders yet. Click Reconnect, then try again. (${err.message})`)
    }
    throw err
  }
}

/** Take an order's items out of stock, or put them back if it was cancelled. Returns the products that changed. */
async function recordOrder(receipt: EtsyReceipt, started: number): Promise<string[]> {
  if (receipt.created_timestamp < started) return []
  const db = createAdminClient()
  const receiptId = String(receipt.receipt_id)

  const cancelled = receipt.status.toLowerCase() === 'canceled'
  if (!cancelled && !receipt.is_paid) return []

  const listingIds = [...new Set(receipt.transactions.flatMap(t => (t.listing_id ? [String(t.listing_id)] : [])))]
  const { data: products, error } = await db
    .from('products')
    .select(`id, etsy_listing_id, product_variants ( ${SITE_VARIANT_COLUMNS} )`)
    .in('etsy_listing_id', listingIds)
  if (error) throw new Error(error.message)

  if (cancelled) {
    const { data: changed, error } = await db.rpc('return_etsy_order_to_stock', { p_receipt_id: receiptId })
    if (error) throw new Error(error.message)
    return changed ? products.map(p => p.id) : []
  }

  const items: { variant_id: string; quantity: number }[] = []
  const unmatched: string[] = []
  for (const { listing_id, title, quantity, sku, product_data } of receipt.transactions) {
    const product = products.find(p => p.etsy_listing_id === String(listing_id))
    if (!product) continue // not linked to anything here
    const property_values = product_data ?? []
    const variant = findVariant(product.product_variants as SiteVariant[], { sku, property_values })
    if (variant) items.push({ variant_id: variant.id, quantity })
    else unmatched.push([`${quantity} of ${title}`, ...property_values.map(p => p.values.join(', '))].join(' / '))
  }

  // Saved even when nothing here changes, so linking a product later can't count an old order
  const { data: changed, error: takeError } = await db.rpc('take_stock_for_etsy_order', {
    p_receipt_id: receiptId,
    p_items: items,
    p_unmatched: unmatched.join('; ') || null,
  })
  if (takeError) throw new Error(takeError.message)
  return changed && items.length ? products.map(p => p.id) : []
}

/** Record every Etsy order that is new or has changed since the last look. Returns the products that changed. */
async function recordNewOrders(started: number, checked: number | null): Promise<string[]> {
  const startedLooking = now()
  // Look back an extra day in case Etsy was slow to list one. Repeats are ignored.
  const receipts = await readOrders(Math.max(started, (checked ?? started) - SECONDS_PER_DAY))
  const changed: string[] = []
  for (const receipt of receipts) changed.push(...await recordOrder(receipt, started))
  await saveTime(CHECKED, startedLooking)
  if (changed.length) revalidateStorefrontFromRoute()
  return changed
}

/** Handle one order Etsy told us about. Returns the products that changed. */
export async function recordEtsyOrder(receiptId: string): Promise<string[]> {
  const { started } = await getStockSyncTimes()
  if (!started) return []
  const changed = await recordOrder(await getReceipt(receiptId), started)
  if (changed.length) revalidateStorefrontFromRoute()
  return changed
}

// ---- Sending counts to Etsy --------------------------------------

interface LinkedProduct {
  id: string
  title: string
  etsy_listing_id: string
  etsy_stock_problem: string | null
  etsy_paused: boolean
}

async function getLinkedProducts(ids?: string[]): Promise<LinkedProduct[]> {
  let query = createAdminClient()
    .from('products')
    .select('id, title, etsy_listing_id, etsy_stock_problem, etsy_paused')
    .not('etsy_listing_id', 'is', null)
    .order('title')
  if (ids) query = query.in('id', ids)
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data
}

async function getVariants(productId: string): Promise<SiteVariant[]> {
  const { data, error } = await createAdminClient()
    .from('product_variants').select(SITE_VARIANT_COLUMNS).eq('product_id', productId)
  if (error) throw new Error(error.message)
  return data
}

async function planFor({ id, etsy_listing_id }: LinkedProduct): Promise<StockPlan & { state?: string; variants: SiteVariant[] }> {
  const inventory = await getListingInventory(etsy_listing_id)
  if (!inventory?.products.length) throw new Error('Etsy has no stock record for this listing')
  const variants = await getVariants(id)
  return { state: inventory.listing?.state, variants, ...inventoryWithSiteStock(inventory, variants) }
}

const countsOf = (variants: SiteVariant[]) => variants.map(v => `${v.id}:${v.inventory_quantity}`).sort().join()

async function saveProduct(id: string, fields: Partial<LinkedProduct>) {
  const { error } = await createAdminClient().from('products').update(fields).eq('id', id)
  if (error) throw new Error(error.message)
}

async function sendStock(product: LinkedProduct, attempt = 1): Promise<void> {
  const { state, update, total, variants } = await planFor(product)

  if (total === 0) {
    // Etsy doesn't say if a listing can stay up with nothing to sell, so hide it until there's stock again
    if (state === 'active') {
      await saveProduct(product.id, { etsy_paused: true })
      await updateListing(product.etsy_listing_id, { state: 'inactive' })
    }
    return
  }
  // Renewing can cost a fee, so that's left to the shop owner
  if (state === 'sold_out' || state === 'expired') {
    throw new Error(`This listing is ${state.replace('_', ' ')} on Etsy but in stock here. Renew it on Etsy to sell it there again`)
  }
  if (update) {
    await updateListingInventory(product.etsy_listing_id, update)
    // If something else sold in the meantime, those counts are already old
    if (attempt < 3 && countsOf(await getVariants(product.id)) !== countsOf(variants)) return sendStock(product, attempt + 1)
  }
  if (product.etsy_paused) {
    if (state === 'inactive') await updateListing(product.etsy_listing_id, { state: 'active' })
    await saveProduct(product.id, { etsy_paused: false })
  }
}

/** Run something for every product, a few at a time. */
async function forEachProduct<T>(products: LinkedProduct[], run: (product: LinkedProduct) => Promise<T>): Promise<T[]> {
  const results: T[] = []
  for (let i = 0; i < products.length; i += AT_ONCE) {
    results.push(...await Promise.all(products.slice(i, i + AT_ONCE).map(run)))
  }
  return results
}

async function sendAllStock(products: LinkedProduct[]) {
  await forEachProduct(products, async product => {
    let problem: string | null = null
    try {
      await sendStock(product)
    } catch (err) {
      console.error(`[etsy] stock for ${product.title}:`, err)
      problem = messageFrom(err)
    }
    if (problem !== product.etsy_stock_problem) await saveProduct(product.id, { etsy_stock_problem: problem })
  })
}

/** Take new Etsy orders off the site's counts, then make every linked listing match. */
export async function syncStock(): Promise<void> {
  const { started, checked } = await getStockSyncTimes()
  if (!started) return
  await recordNewOrders(started, checked)
  await sendAllStock(await getLinkedProducts())
}

/**
 * Update the Etsy listings of products whose stock just changed here. Run it with `after`, so nobody
 * waits for Etsy. If it fails, the daily check puts things right.
 */
export async function sendStockToEtsy(changed: { productIds: string[] } | { variantIds: string[] }): Promise<void> {
  try {
    const { started, checked } = await getStockSyncTimes()
    if (!started) return

    let ids: string[]
    if ('productIds' in changed) {
      ids = changed.productIds
    } else {
      const { data, error } = await createAdminClient()
        .from('product_variants').select('product_id').in('id', changed.variantIds)
      if (error) throw new Error(error.message)
      ids = data.map(v => v.product_id as string)
    }
    // Orders first, or a sale on Etsy a moment ago would be put back on sale
    ids.push(...await recordNewOrders(started, checked))
    await sendAllStock(await getLinkedProducts([...new Set(ids)]))
  } catch (err) {
    console.error('[etsy] stock update failed:', err)
  }
}

// ---- For the admin page ------------------------------------------

export interface StockPreview {
  title: string
  changes: StockPlan['changes']
  willHide: boolean
  problem: string | null
}

/** What sending stock to every linked listing would change. Listings that already match are left out. */
export async function previewStock(): Promise<StockPreview[]> {
  await readOrders(now()) // so a missing permission shows up here and not after turning it on
  const previews = await forEachProduct(await getLinkedProducts(), async (product): Promise<StockPreview> => {
    try {
      const { changes, total, state } = await planFor(product)
      return { title: product.title, changes, willHide: total === 0 && state === 'active', problem: null }
    } catch (err) {
      return { title: product.title, changes: [], willHide: false, problem: messageFrom(err) }
    }
  })
  return previews.filter(p => p.changes.length || p.willHide || p.problem)
}

/** Recent Etsy sales of linked products that couldn't be taken off a count here. */
export async function getUnmatchedSales(): Promise<{ receipt_id: string; unmatched: string }[]> {
  const twoWeeksAgo = new Date(Date.now() - 14 * SECONDS_PER_DAY * 1000).toISOString()
  const { data, error } = await createAdminClient()
    .from('etsy_orders').select('receipt_id, unmatched')
    .not('unmatched', 'is', null).eq('status', 'taken').gte('created_at', twoWeeksAgo)
  if (error) throw new Error(error.message)
  return data
}
