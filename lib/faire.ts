// Faire API client
// Uses OAuth tokens — requires X-FAIRE-APP-CREDENTIALS + X-FAIRE-OAUTH-ACCESS-TOKEN headers
// Checked against Faire's API definition (Dec 2026), exported from https://developers.faire.com/docs

const BASE_URL = 'https://www.faire.com/external-api/v2'

export function isFaireConnected(): boolean {
  const { FAIRE_APPLICATION_ID, FAIRE_APPLICATION_SECRET, FAIRE_ACCESS_TOKEN } = process.env
  return !!(FAIRE_APPLICATION_ID && FAIRE_APPLICATION_SECRET && FAIRE_ACCESS_TOKEN)
}

function faireHeaders() {
  const appId = process.env.FAIRE_APPLICATION_ID!
  const appSecret = process.env.FAIRE_APPLICATION_SECRET!
  const accessToken = process.env.FAIRE_ACCESS_TOKEN!
  const credentials = Buffer.from(`${appId}:${appSecret}`).toString('base64')
  return {
    'Content-Type': 'application/json',
    'X-FAIRE-APP-CREDENTIALS': credentials,
    'X-FAIRE-OAUTH-ACCESS-TOKEN': accessToken,
  }
}

async function faireRequest(path: string, options: RequestInit = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: { ...faireHeaders(), ...options.headers },
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Faire API error ${res.status} on ${path}: ${body}`)
  }
  return res.json()
}

// ---- Types -------------------------------------------------------

export type FaireImage = {
  id: string
  url: string
  sequence: number
  tags?: string[]
}

type FaireMoney = { amount_minor: number; currency: string }

/** A variant has one of these for each country or region it's sold in. */
export type FairePrice = {
  geo_constraint: { country?: string; country_group?: string }
  wholesale_price?: FaireMoney
  retail_price?: FaireMoney
}

export type FaireVariant = {
  id: string
  sku?: string
  lifecycle_state?: FaireProduct['lifecycle_state']
  available_quantity?: number
  options?: { name: string; value: string }[]
  prices?: FairePrice[]
}

export type FaireProduct = {
  id: string
  name: string
  short_description?: string
  description?: string
  lifecycle_state: 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED' | 'DELETED'
  variants: FaireVariant[]
  images: FaireImage[]
}

// ---- Product fetching --------------------------------------------

export async function getFaireProduct(faireProductId: string): Promise<FaireProduct> {
  return faireRequest(`/products/${faireProductId}`)
}

export async function listFaireProducts(): Promise<FaireProduct[]> {
  const products: FaireProduct[] = []
  let cursor: string | undefined

  while (true) {
    const path = cursor
      ? `/products?limit=50&cursor=${encodeURIComponent(cursor)}`
      : '/products?limit=50'

    const data = await faireRequest(path) as {
      products: FaireProduct[]
      cursor?: string
      page: number
    }

    products.push(...data.products)

    if (!data.cursor || data.cursor === cursor || data.products.length < 50) break
    cursor = data.cursor
  }

  return products
}

// ---- Product updates ---------------------------------------------

export async function updateFaireProduct(
  faireProductId: string,
  updates: {
    name?: string
    short_description?: string
    description?: string
    images?: { id?: string; url: string; sequence?: number }[]
  }
): Promise<FaireProduct> {
  return faireRequest(`/products/${faireProductId}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  })
}

// ---- Product creation --------------------------------------------

export type FaireProductCreatePayload = {
  idempotence_token: string
  name: string
  short_description?: string
  description?: string
  lifecycle_state?: 'DRAFT' | 'PUBLISHED'
  unit_multiplier?: number
  minimum_order_quantity?: number
  made_in_country?: string
  variant_option_sets?: Array<{ name: string; values: string[] }>
  variants: Array<{
    idempotence_token: string
    sku: string
    available_quantity: number
    options: { name: string; value: string }[]
    prices: FairePrice[]
  }>
  images?: { url: string }[]
}

export async function createFaireProduct(payload: FaireProductCreatePayload): Promise<FaireProduct> {
  return faireRequest('/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

// ---- Prices and stock --------------------------------------------

// Updates are sent this many variants at a time
const BATCH = 50

function batches<T>(items: T[]): T[][] {
  return Array.from({ length: Math.ceil(items.length / BATCH) }, (_, i) => items.slice(i * BATCH, (i + 1) * BATCH))
}

/** Faire applies what it can and lists the rest here, by variant ID. */
type BulkErrors = Record<string, { error_code: string; message?: string }>

/** Set prices by variant ID. Returns the IDs of variants Faire didn't update. */
export async function updateFairePrices(updates: { product_variant_id: string; prices: FairePrice[] }[]): Promise<string[]> {
  const failed: string[] = []
  for (const prices of batches(updates)) {
    const { bulk_validation_errors } = await faireRequest('/product-prices/by-product-variant-ids', {
      method: 'PATCH',
      body: JSON.stringify({ prices, accept_partial_success: true }),
    }) as { bulk_validation_errors?: BulkErrors }
    failed.push(...Object.keys(bulk_validation_errors ?? {}))
  }
  return failed
}

/** The units on hand for each variant ID, or null where Faire isn't counting. */
export async function getFaireStock(variantIds: string[]): Promise<Map<string, number | null>> {
  const stock = new Map<string, number | null>()
  for (const ids of batches(variantIds)) {
    const { inventories } = await faireRequest(
      `/product-inventory/by-product-variant-ids?ids=${ids.map(encodeURIComponent).join(',')}`,
    ) as { inventories?: Record<string, { on_hand_quantity?: { type?: 'QUANTITY' | 'UNTRACKED'; quantity?: number } }> }
    for (const [id, { on_hand_quantity }] of Object.entries(inventories ?? {})) {
      stock.set(id, on_hand_quantity?.type === 'UNTRACKED' ? null : on_hand_quantity?.quantity ?? null)
    }
  }
  return stock
}

/**
 * Set the units on hand by variant ID. Faire takes its own unshipped orders off this number to get
 * what's available. Returns the IDs of variants Faire didn't update.
 */
export async function updateFaireStock(updates: { product_variant_id: string; on_hand_quantity: number }[]): Promise<string[]> {
  const failed: string[] = []
  for (const inventories of batches(updates)) {
    const { bulk_validation_errors } = await faireRequest('/product-inventory/by-product-variant-ids', {
      method: 'PATCH',
      body: JSON.stringify({ inventories, accept_partial_success: true }),
    }) as { bulk_validation_errors?: BulkErrors }
    failed.push(...Object.keys(bulk_validation_errors ?? {}))
  }
  return failed
}
