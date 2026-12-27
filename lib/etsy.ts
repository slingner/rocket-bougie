// Etsy Open API v3 client (server only)
// Docs: https://developer.etsy.com/documentation/

import sharp from 'sharp'
import { createAdminClient } from '@/lib/supabase/server'
import { withoutParentheses } from './etsy-utils'
import type {
  EtsyInventory, EtsyInventoryUpdate, EtsyListing, EtsyListingImage, EtsyProcessingProfile, EtsyReceipt,
  EtsyReturnPolicy, EtsyShippingProfile,
} from './etsy-utils'

const API_BASE = 'https://openapi.etsy.com/v3/application'
const TOKEN_URL = 'https://api.etsy.com/v3/public/oauth/token'
// Next.js reuses the answer when a page makes the same request twice, which would break retries
// and token refreshes. Requests with a signal are always sent.
const timeout = () => AbortSignal.timeout(30_000)

const PAGE_SIZE = 100 // the most Etsy returns at once
export const MAX_IMAGES = 20

// ---- Sign-in tokens ----------------------------------------------

const TOKEN_KEYS = {
  access: 'etsy_access_token',
  refresh: 'etsy_refresh_token',
  expiresAt: 'etsy_token_expires_at',
} as const

async function getStoredTokens() {
  const { data, error } = await createAdminClient()
    .from('app_settings')
    .select('key, value')
    .in('key', Object.values(TOKEN_KEYS))
    .abortSignal(timeout())
  if (error) throw new Error(`Could not read the Etsy sign-in: ${error.message}`)

  const values = Object.fromEntries(data.map(row => [row.key, row.value as string]))
  return {
    accessToken: values[TOKEN_KEYS.access] as string | undefined,
    refreshToken: values[TOKEN_KEYS.refresh] as string | undefined,
    expiresAt: Number(values[TOKEN_KEYS.expiresAt] ?? 0),
  }
}

export async function isEtsyConnected(): Promise<boolean> {
  return !!(await getStoredTokens()).accessToken
}

/** Trade a sign-in code or refresh token for new tokens, and save them. */
export async function requestTokens(grant: Record<string, string>): Promise<string> {
  const resp = await fetch(TOKEN_URL, {
    method: 'POST',
    signal: timeout(),
    body: new URLSearchParams({ client_id: process.env.ETSY_API_KEYSTRING!, ...grant }),
  })
  if (!resp.ok) throw new Error(`Etsy sign-in failed (${resp.status}): ${await resp.text()}`)

  const tokens = await resp.json() as { access_token: string; refresh_token: string; expires_in: number }
  const updated_at = new Date().toISOString()
  const { error } = await createAdminClient().from('app_settings').upsert([
    { key: TOKEN_KEYS.access, value: tokens.access_token, updated_at },
    { key: TOKEN_KEYS.refresh, value: tokens.refresh_token, updated_at },
    { key: TOKEN_KEYS.expiresAt, value: String(Date.now() + tokens.expires_in * 1000), updated_at },
  ])
  if (error) throw new Error(`Could not save the Etsy sign-in: ${error.message}`)
  return tokens.access_token
}

// Requests that run at the same time share one refresh
let refreshing: Promise<string> | null = null

/** A working access token. Pass the one Etsy just rejected to get a different one. */
async function getAccessToken(rejected?: string): Promise<string> {
  const { accessToken, refreshToken, expiresAt } = await getStoredTokens()
  if (!accessToken || !refreshToken) throw new Error('Etsy is not connected')
  if (accessToken !== rejected && Date.now() < expiresAt - 60_000) return accessToken

  refreshing ??= requestTokens({ grant_type: 'refresh_token', refresh_token: refreshToken })
    .catch(async err => {
      // Another request may have refreshed the sign-in at the same moment
      const latest = await getStoredTokens()
      if (latest.accessToken && latest.accessToken !== accessToken) return latest.accessToken
      console.error('[etsy]', err)
      throw new Error('The Etsy sign-in has expired. Use Reconnect on the Etsy page to sign in again.')
    })
    .finally(() => { refreshing = null })
  return refreshing
}

// ---- Requests ----------------------------------------------------

export class EtsyError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}

type FormFields = Record<string, string | number | boolean | string[] | undefined>

/** Etsy takes listing details as form fields, with lists separated by commas. */
function formBody(fields: FormFields): URLSearchParams {
  const body = new URLSearchParams()
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) body.set(key, String(value))
  }
  return body
}

async function etsyRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  let token = await getAccessToken()

  for (let attempt = 1; ; attempt++) {
    const resp = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: timeout(),
      headers: {
        ...options.headers,
        'x-api-key': `${process.env.ETSY_API_KEYSTRING}:${process.env.ETSY_API_SHARED_SECRET}`,
        Authorization: `Bearer ${token}`,
      },
    })
    if (resp.ok) return resp.json()

    if (attempt < 3 && resp.status === 401) {
      token = await getAccessToken(token)
      continue
    }
    // Over the per-second limit clears quickly. Over the daily limit doesn't, so don't wait for that.
    const wait = Number(resp.headers.get('retry-after') ?? 1)
    if (attempt < 3 && resp.status === 429 && wait <= 5) {
      await new Promise(resolve => setTimeout(resolve, wait * 1000 * attempt))
      continue
    }

    const text = await resp.text()
    let message = text
    try { message = JSON.parse(text).error ?? text } catch { /* not JSON, so show it as is */ }
    throw new EtsyError(`Etsy: ${message} (${resp.status})`, resp.status)
  }
}

function shopPath(path: string): string {
  const shopId = process.env.ETSY_SHOP_ID
  if (!shopId) throw new Error('ETSY_SHOP_ID is not set')
  return `/shops/${shopId}${path}`
}

// ---- Reading -----------------------------------------------------

/** Every active listing in the shop, with images. */
export async function getActiveListings(): Promise<EtsyListing[]> {
  const getPage = (offset: number) => etsyRequest<{ count: number; results: EtsyListing[] }>(
    shopPath(`/listings?state=active&includes=Images&limit=${PAGE_SIZE}&offset=${offset}`)
  )
  const first = await getPage(0)
  const offsets = []
  for (let offset = PAGE_SIZE; offset < first.count; offset += PAGE_SIZE) offsets.push(offset)
  const rest = await Promise.all(offsets.map(getPage))
  return [first, ...rest].flatMap(page => page.results)
}

export function getListing(listingId: string): Promise<EtsyListing> {
  return etsyRequest(`/listings/${listingId}?includes=Images`)
}

/** A listing's variants, prices and stock, and whether it's active. Null for listings that never had any set up. */
export async function getListingInventory(listingId: string): Promise<EtsyInventory | null> {
  try {
    return await etsyRequest<EtsyInventory>(`/listings/${listingId}/inventory?includes=Listing`)
  } catch (err) {
    if (err instanceof EtsyError && err.status === 404) return null
    throw err
  }
}

/** One order. Reading orders needs the transactions_r permission. */
export function getReceipt(receiptId: string): Promise<EtsyReceipt> {
  return etsyRequest(shopPath(`/receipts/${receiptId}`))
}

/** Every order that is new or has changed since a time (in seconds). */
export async function getReceiptsChangedSince(since: number): Promise<EtsyReceipt[]> {
  const receipts: EtsyReceipt[] = []
  for (;;) {
    const page = await etsyRequest<{ count: number; results: EtsyReceipt[] }>(
      shopPath(`/receipts?min_last_modified=${since}&sort_on=created&sort_order=asc&limit=${PAGE_SIZE}&offset=${receipts.length}`)
    )
    receipts.push(...page.results)
    if (page.results.length < PAGE_SIZE) return receipts
  }
}

export async function getShippingProfiles(): Promise<EtsyShippingProfile[]> {
  return (await etsyRequest<{ results: EtsyShippingProfile[] }>(shopPath('/shipping-profiles'))).results
}

export async function getReturnPolicies(): Promise<EtsyReturnPolicy[]> {
  return (await etsyRequest<{ results: EtsyReturnPolicy[] }>(shopPath('/policies/return'))).results
}

export async function getShopSections(): Promise<{ shop_section_id: number; title: string }[]> {
  return (await etsyRequest<{ results: { shop_section_id: number; title: string }[] }>(shopPath('/sections'))).results
}

export async function getProcessingProfiles(): Promise<EtsyProcessingProfile[]> {
  return (await etsyRequest<{ results: EtsyProcessingProfile[] }>(
    shopPath(`/readiness-state-definitions?limit=${PAGE_SIZE}`)
  )).results
}

// ---- Writing -----------------------------------------------------

/** Create a draft. Nothing is public until it's published on Etsy. */
export function createDraftListing(fields: {
  title: string
  description: string
  price: number
  quantity: number
  when_made: string
  taxonomy_id: number
  shipping_profile_id: number
  readiness_state_id: number
  return_policy_id?: number
  shop_section_id?: number
  tags: string[]
  materials: string[]
}): Promise<{ listing_id: number }> {
  return etsyRequest(shopPath('/listings'), {
    method: 'POST',
    body: formBody({ ...fields, who_made: 'i_did', is_supply: false, type: 'physical' }),
  })
}

/** Prices can't be changed here. Etsy only takes those through updateListingInventory. */
export async function updateListing(
  listingId: string,
  fields: { title?: string; description?: string; state?: 'active' | 'inactive' },
): Promise<void> {
  await etsyRequest(shopPath(`/listings/${listingId}`), { method: 'PATCH', body: formBody(fields) })
}

export async function updateListingInventory(listingId: string, inventory: EtsyInventoryUpdate): Promise<void> {
  // Etsy refuses three options unless the request says it knows about them
  const query = inventory.products[0].property_values.length > 2 ? '?max_variations_supported=3' : ''
  const send = (body: EtsyInventoryUpdate) => etsyRequest(`/listings/${listingId}/inventory${query}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  try {
    await send(inventory)
  } catch (err) {
    // Listings can have names like "Small (8x10)", which Etsy's docs say it won't take from an app
    const cleaned = withoutParentheses(inventory)
    const refused = err instanceof EtsyError && err.status === 400
    if (!refused || JSON.stringify(cleaned) === JSON.stringify(inventory)) throw err
    await send(cleaned)
  }
}

/** A photo in a format Etsy takes. Anything else is saved as a JPEG. */
export async function downloadPhoto(url: string): Promise<Blob> {
  const resp = await fetch(url, { signal: timeout() })
  if (!resp.ok) throw new Error(`could not download a photo (${resp.status})`)
  const file = await resp.blob()
  if (['image/jpeg', 'image/png', 'image/gif'].includes(file.type)) return file
  const jpeg = await sharp(Buffer.from(await file.arrayBuffer())).flatten({ background: '#fff' }).jpeg({ quality: 92 }).toBuffer()
  return new Blob([new Uint8Array(jpeg)], { type: 'image/jpeg' })
}

async function sendListingImage(listingId: string, file: Blob, altText: string, rank: number): Promise<string> {
  const form = new FormData()
  form.append('image', file, `image-${rank}.${file.type.split('/')[1]}`)
  form.append('rank', String(rank))
  form.append('alt_text', altText.slice(0, 500))
  const { listing_image_id } = await etsyRequest<EtsyListingImage>(
    shopPath(`/listings/${listingId}/images`), { method: 'POST', body: form },
  )
  return String(listing_image_id)
}

/** Add a photo to a listing at a position, counting from 1. Returns the photo's id on Etsy. */
export async function uploadListingImage(
  listingId: string,
  { url, altText, rank }: { url: string; altText: string; rank: number },
): Promise<string> {
  return sendListingImage(listingId, await downloadPhoto(url), altText, rank)
}

/** Upload images in order. Returns how many failed, so one bad photo doesn't stop the rest. */
export async function uploadListingImages(
  listingId: number,
  images: { url: string; altText: string }[],
): Promise<{ failed: number; firstError?: string }> {
  // Download together, then upload one at a time so they keep their order on Etsy
  const files = await Promise.allSettled(images.slice(0, MAX_IMAGES).map(({ url }) => downloadPhoto(url)))

  let rank = 1
  const errors: string[] = []
  for (const [i, file] of files.entries()) {
    try {
      if (file.status === 'rejected') throw file.reason
      await sendListingImage(String(listingId), file.value, images[i].altText, rank)
      rank++
    } catch (err) {
      console.error('[etsy] image upload failed:', err)
      errors.push(err instanceof Error ? err.message : String(err))
    }
  }
  return { failed: errors.length, firstError: errors[0] }
}

/** Add a video to a listing. Etsy decides whether its length and size are allowed. */
export async function uploadListingVideo(listingId: string, url: string): Promise<void> {
  const resp = await fetch(url, { signal: timeout() })
  if (!resp.ok) throw new Error(`could not download the video (${resp.status})`)
  const name = new URL(url).pathname.split('/').pop()!
  const form = new FormData()
  form.append('video', await resp.blob(), name)
  form.append('name', name)
  await etsyRequest(shopPath(`/listings/${listingId}/videos`), { method: 'POST', body: form })
}

/** The photo each option shows when a shopper picks it. */
type VariationImage = { property_id: number; value_id: number; image_id: number }

export async function getVariationImages(listingId: string): Promise<VariationImage[]> {
  return (await etsyRequest<{ results: VariationImage[] }>(shopPath(`/listings/${listingId}/variation-images`))).results
}

/** Replaces all of the listing's option photos. */
export async function setVariationImages(listingId: string, variation_images: VariationImage[]): Promise<void> {
  await etsyRequest(shopPath(`/listings/${listingId}/variation-images`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ variation_images }),
  })
}
