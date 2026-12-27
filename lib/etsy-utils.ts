// Pure Etsy helpers and types. No server imports, so client components can use them too.
// Rules here come from Etsy's API docs: https://developer.etsy.com/documentation/

import { decodeEntities } from './formatting'

type EtsyMoney = { amount: number; divisor: number; currency_code: string }

export interface EtsyListing {
  listing_id: number
  title: string
  description: string
  state: 'active' | 'inactive' | 'sold_out' | 'draft' | 'removed' | 'expired'
  price: EtsyMoney
  url: string
  images?: EtsyListingImage[]
}

export interface EtsyListingImage {
  listing_image_id: number
  url_570xN: string
  url_fullxfull: string
  rank: number
  alt_text?: string | null
}

export interface EtsyPropertyValue {
  property_id: number
  property_name: string
  scale_id: number | null
  value_ids: number[]
  values: string[]
}

export interface EtsyInventory {
  products: {
    sku: string | null
    property_values: EtsyPropertyValue[]
    offerings: { quantity: number; price: EtsyMoney; is_enabled: boolean; readiness_state_id: number | null }[]
  }[]
  price_on_property: number[]
  quantity_on_property: number[]
  sku_on_property: number[]
  readiness_state_on_property?: number[] | null
  listing?: Pick<EtsyListing, 'state'> | null
}

/** The body Etsy expects when saving inventory. It always replaces the whole list. */
export interface EtsyInventoryUpdate {
  products: {
    sku: string
    property_values: EtsyPropertyValue[]
    offerings: { quantity: number; price: number; is_enabled: boolean; readiness_state_id: number | null }[]
  }[]
  price_on_property: number[]
  quantity_on_property: number[]
  sku_on_property: number[]
  readiness_state_on_property: number[]
}

/** An Etsy order. */
export interface EtsyReceipt {
  receipt_id: number
  status: string
  is_paid: boolean
  created_timestamp: number
  transactions: {
    listing_id: number | null
    title: string
    quantity: number
    sku: string | null
    product_data: EtsyPropertyValue[] | null
  }[]
}

export interface EtsyShippingProfile {
  shipping_profile_id: number
  title: string
}

export interface EtsyReturnPolicy {
  return_policy_id: number
  accepts_returns: boolean
  accepts_exchanges: boolean
}

export interface EtsyProcessingProfile {
  readiness_state_id: number
  readiness_state: 'ready_to_ship' | 'made_to_order'
  processing_days_display_label: string
}

export interface SiteVariant {
  id: string
  sku: string | null
  option1_name: string | null
  option1_value: string | null
  option2_name: string | null
  option2_value: string | null
  option3_name: string | null
  option3_value: string | null
  price: number
  inventory_quantity: number | null
  inventory_policy: string | null
}

export function etsyPriceToDecimal(price: { amount: number; divisor: number }): number {
  return price.amount / price.divisor
}

// ---- Text --------------------------------------------------------

const MAX_TITLE_LENGTH = 140
const MAX_TAGS = 13
const MAX_TAG_LENGTH = 20

/** Etsy rejects some symbols in titles, and allows %, :, & and + only once each. */
export function cleanEtsyTitle(title: string): string {
  let cleaned = title.replace(/[^\p{L}\p{Nd}\p{P}\p{Sm}\p{Zs}™©®]/gu, '')
  for (const [symbol, replacement] of [['&', 'and'], ['+', 'and'], ['%', ''], [':', '']]) {
    let seen = false
    cleaned = cleaned.replaceAll(symbol, () => {
      if (seen) return replacement
      seen = true
      return symbol
    })
  }
  return cleaned.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE_LENGTH).trim()
}

/** Drop tags Etsy would reject, along with repeats, and keep the first 13. */
export function cleanEtsyTags(tags: string[]): string[] {
  const cleaned = tags
    .map(t => t.replace(/[^\p{L}\p{Nd}\p{Zs}\-'™©®]/gu, '').replace(/\s+/g, ' ').trim().toLowerCase())
    .filter(t => t.length >= 2 && t.length <= MAX_TAG_LENGTH)
  return [...new Set(cleaned)].slice(0, MAX_TAGS)
}

/** Etsy descriptions are plain text, and ours are HTML. */
export function etsyDescriptionToHtml(description: string): string {
  return decodeEntities(description)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map(paragraph => paragraph.trim())
    .filter(Boolean)
    .map(paragraph => `<p>${paragraph.replace(/\n/g, '<br>')}</p>`)
    .join('')
}

// ---- Variants and inventory --------------------------------------

// "Framing" is one of Etsy's own properties for prints (checked against taxonomy 119, 2026-03-25)
const ETSY_PROPERTY_IDS: Record<string, number> = { frame: 145330288558, framing: 145330288558 }
// Etsy's two free-form "custom" properties
const ETSY_CUSTOM_PROPERTY_IDS = [513, 514]
const MAX_QUANTITY = 999

// Etsy doesn't allow parentheses in variation names or values
const cleanOption = (text: string) => text.replace(/[()]/g, '').replace(/\s+/g, ' ').trim()

/** A variant's real options. Products without any have a placeholder called "Default Title". */
function variantOptions(v: SiteVariant): { name: string; value: string }[] {
  return ([
    [v.option1_name, v.option1_value],
    [v.option2_name, v.option2_value],
    [v.option3_name, v.option3_value],
  ] as const).flatMap(([name, value]) =>
    name && value && value !== 'Default Title' ? [{ name: cleanOption(name), value: cleanOption(value) }] : []
  )
}

/** Which properties a price, quantity or SKU depends on. Etsy accepts none, one, or all of them. */
function propertiesThatChange<T extends { property_values: EtsyPropertyValue[] }>(
  products: T[],
  read: (product: T) => string | number | null,
): number[] {
  if (new Set(products.map(read)).size <= 1) return []
  const ids = products[0].property_values.map(p => p.property_id)
  const single = ids.find(id => {
    const seen = new Map<string, string | number | null>()
    return products.every(product => {
      const option = product.property_values.find(p => p.property_id === id)?.values.join() ?? ''
      if (!seen.has(option)) seen.set(option, read(product))
      return seen.get(option) === read(product)
    })
  })
  return single === undefined ? ids : [single]
}

/**
 * Work out the *_on_property fields. If one of them lists every property, the rest must too (or be empty).
 * `ownStock` gives every option its own count, even when the counts happen to be equal.
 */
function withOnProperty(products: EtsyInventoryUpdate['products'], ownStock = false): EtsyInventoryUpdate {
  const allIds = products[0].property_values.map(p => p.property_id)
  const fields = {
    price_on_property: propertiesThatChange(products, p => p.offerings[0].price),
    quantity_on_property: ownStock ? allIds : propertiesThatChange(products, p => p.offerings[0].quantity),
    sku_on_property: propertiesThatChange(products, p => p.sku),
    readiness_state_on_property: propertiesThatChange(products, p => p.offerings[0].readiness_state_id),
  }
  const lists = Object.values(fields)
  if (allIds.length > 1 && lists.some(ids => ids.length === allIds.length)) {
    for (const key of Object.keys(fields) as (keyof typeof fields)[]) {
      if (fields[key].length) fields[key] = allIds
    }
  }
  return { products, ...fields }
}

/** Build the inventory for a new listing, with the site's stock counts. */
export function buildEtsyInventory(variants: SiteVariant[], readinessStateId: number): EtsyInventoryUpdate {
  const options = variants.map(variantOptions)
  const names = [...new Set(options.flat().map(o => o.name))]

  const customIds = [...ETSY_CUSTOM_PROPERTY_IDS]
  const usedIds = new Set<number>()
  const propertyIds = new Map<string, number>()
  for (const name of names) {
    const known = ETSY_PROPERTY_IDS[name.toLowerCase()]
    const id = known && !usedIds.has(known) ? known : customIds.shift()
    if (!id) throw new Error('Etsy only allows two custom options per listing')
    usedIds.add(id)
    propertyIds.set(name, id)
  }

  if (options.some(o => o.length !== names.length)) {
    throw new Error(`Every variant needs a value for each option (${names.join(', ')})`)
  }
  if (new Set(options.map(o => optionKey(o.map(x => x.value)))).size !== variants.length) {
    throw new Error('Two or more variants have the same options')
  }

  return withOnProperty(variants.map((v, i) => {
    const stock = Math.max(v.inventory_quantity ?? 0, 0)
    // Options that allow backorders are always for sale, and Etsy needs at least one for that
    const quantity = Math.min(v.inventory_policy === 'continue' ? Math.max(stock, 1) : stock, MAX_QUANTITY)
    return {
      sku: v.sku ?? '',
      property_values: options[i].map(o => ({
        property_id: propertyIds.get(o.name)!,
        property_name: o.name,
        scale_id: null,
        value_ids: [],
        values: [o.value],
      })),
      offerings: [{
        price: Number(v.price),
        quantity,
        is_enabled: quantity > 0, // sold out on the site, so hidden on Etsy
        readiness_state_id: readinessStateId,
      }],
    }
  }), true)
}

const SIZE = /(\d+(?:\.\d+)?)\s*(?:["”″]|''|in\b|inch(?:es)?\b)?\s*[x×]\s*(\d+(?:\.\d+)?)\s*(?:["”″]|''|in\b|inch(?:es)?\b)?/

/**
 * What an option comes down to, so the same thing matches however it's worded: 'Small (8” x 10”)' is
 * "8x10". Unframed comes out empty, because a listing that doesn't mention frames sells plain prints.
 */
function optionParts(value: string): string[] {
  const text = cleanOption(decodeEntities(value)).toLowerCase()
  const size = text.match(SIZE)
  const rest = (size ? text.replace(SIZE, ' ').replace(/\b(small|medium|large|print)\b/g, ' ') : text)
    .replace(/[\s,/|:–-]+/g, ' ').trim()
  const frame = /^(unframed( print)?|no frame|without frame)$/.test(rest) ? ''
    : /^((\+|and|with|with a) )?framed?( print)?$/.test(rest) ? 'framed'
    : rest
  return [size ? `${size[1]}x${size[2]}` : '', frame].filter(Boolean)
}

const optionKey = (values: string[]) => values.flatMap(optionParts).sort().join(' / ')

const onlyOne = <T,>(items: T[]): T | undefined => (items.length === 1 ? items[0] : undefined)

/** Pair each variant with its Etsy counterpart, by SKU first and then by option values. */
export function matchVariants(variants: SiteVariant[], inventory: Pick<EtsyInventory, 'products'>) {
  const { products } = inventory
  return variants.map(variant => {
    if (variants.length === 1 && products.length === 1) return { variant, product: products[0] }
    const sameSku = variant.sku && variants.filter(v => v.sku === variant.sku).length === 1
      ? onlyOne(products.filter(p => p.sku === variant.sku))
      : undefined
    const key = optionKey(variantOptions(variant).map(o => o.value))
    const sameOptions = onlyOne(products.filter(p => optionKey(p.property_values.flatMap(x => x.values)) === key))
    return { variant, product: sameSku ?? sameOptions }
  })
}

type EtsyProduct = EtsyInventory['products'][number]

/** The same inventory with option names Etsy accepts. */
export function withoutParentheses(inventory: EtsyInventoryUpdate): EtsyInventoryUpdate {
  return {
    ...inventory,
    products: inventory.products.map(product => ({
      ...product,
      property_values: product.property_values.map(p => {
        const values = p.values.map(cleanOption)
        return values.join() === p.values.join() ? p : { ...p, values, value_ids: [] }
      }),
    })),
  }
}

/** The listing's current inventory in the form Etsy takes back, with each offering run through `edit`. */
function editedProducts(
  inventory: EtsyInventory,
  edit: (offering: EtsyInventoryUpdate['products'][number]['offerings'][number], product: EtsyProduct) => void,
): EtsyInventoryUpdate['products'] {
  return inventory.products.map(product => ({
    sku: product.sku ?? '',
    property_values: product.property_values.map(({ property_id, property_name, scale_id, value_ids, values }) =>
      ({ property_id, property_name, scale_id, value_ids, values })),
    offerings: product.offerings.map(({ price, quantity, is_enabled, readiness_state_id }) => {
      const offering = { price: etsyPriceToDecimal(price), quantity, is_enabled, readiness_state_id }
      edit(offering, product)
      return offering
    }),
  }))
}

/**
 * The listing's current inventory with the site's prices put in. Quantities, SKUs and everything
 * else stay as they are on Etsy. Returns null when the prices already match.
 */
export function inventoryWithSitePrices(inventory: EtsyInventory, variants: SiteVariant[]): EtsyInventoryUpdate | null {
  const newPrices = new Map(matchOptions(inventory, variants).map(([product, variant]) => [product, Number(variant.price)]))
  let changed = false
  const products = editedProducts(inventory, (offering, product) => {
    const price = newPrices.get(product) ?? offering.price
    if (Math.round(price * 100) !== Math.round(offering.price * 100)) changed = true
    offering.price = price
  })
  return changed ? withOnProperty(products) : null
}

// ---- Stock -------------------------------------------------------

/** The site variant for something on Etsy (a listing's option or an order's item), by options first and then SKU. */
export function findVariant(
  variants: SiteVariant[],
  { sku, property_values }: { sku: string | null; property_values: Pick<EtsyPropertyValue, 'values'>[] },
): SiteVariant | undefined {
  if (variants.length === 1) return variants[0]
  const key = optionKey(property_values.flatMap(p => p.values))
  return onlyOne(variants.filter(v => optionKey(variantOptions(v).map(o => o.value)) === key))
    ?? (sku ? onlyOne(variants.filter(v => v.sku === sku)) : undefined)
}

const etsyOptionName = (product: EtsyProduct) =>
  product.property_values.map(p => decodeEntities(p.values.join(', '))).join(' / ') || 'the listing'

/** Pair each Etsy option with its site variant. Throws if something for sale on Etsy doesn't line up. */
function matchOptions(inventory: EtsyInventory, variants: SiteVariant[]): [EtsyProduct, SiteVariant][] {
  const matches = new Map(inventory.products.map(product => [product, findVariant(variants, product)]))
  const forSale = inventory.products.filter(p => p.offerings.some(o => o.is_enabled))
  const unmatched = forSale.filter(p => !matches.get(p))
  if (unmatched.length) {
    throw new Error(`These Etsy options don't match any on this site: ${unmatched.map(etsyOptionName).join('; ')}`)
  }
  const taken = new Set(forSale.map(p => matches.get(p)))
  if (taken.size < forSale.length) {
    throw new Error(`More than one Etsy option matches the same one on this site: ${forSale.map(etsyOptionName).join('; ')}`)
  }
  // An option that's switched off on Etsy only comes back if nothing else is selling that variant
  for (const product of inventory.products) {
    if (forSale.includes(product)) continue
    if (taken.has(matches.get(product))) matches.delete(product)
    else taken.add(matches.get(product))
  }
  return [...matches].flatMap(([product, variant]) => (variant ? [[product, variant] as [EtsyProduct, SiteVariant]] : []))
}

export interface StockPlan {
  /** Null when Etsy already has the right counts. */
  update: EtsyInventoryUpdate | null
  /** `price` is there for options that are being added. */
  changes: { option: string; from: number; to: number; price?: number }[]
  /** How many of anything in the listing can be bought once the update is in. */
  total: number
}

const isFramed = (variant: SiteVariant) => variantOptions(variant).some(o => optionParts(o.value).includes('framed'))

/**
 * Framed prints that are in stock here but have no option on Etsy. Adds a Frame choice to the listing's
 * sizes, with the site's prices. Every combination is sent, so sizes with none framed are switched off.
 */
function addFramedOptions(
  inventory: EtsyInventory,
  variants: SiteVariant[],
  matches: Map<EtsyProduct, SiteVariant>,
  products: EtsyInventoryUpdate['products'],
): { products: EtsyInventoryUpdate['products']; added: StockPlan['changes'] } {
  const onEtsy = new Set(matches.values())
  const missing = variants.filter(v => isFramed(v) && (v.inventory_quantity ?? 0) > 0 && !onEtsy.has(v))
  if (!missing.length) return { products, added: [] }

  const framedVersion = (product: EtsyProduct) => {
    const key = [optionKey(product.property_values.flatMap(p => p.values)), 'framed'].sort().join(' / ')
    return variants.find(v => optionKey(variantOptions(v).map(o => o.value)) === key)
  }
  const sizesOnly = matches.size === inventory.products.length && ![...onEtsy].some(isFramed)
    && inventory.products.every(p => p.property_values.length === 1)
  if (!sizesOnly || missing.some(v => !inventory.products.some(p => framedVersion(p) === v))) {
    const names = missing.map(v => variantOptions(v).map(o => o.value).join(' '))
    throw new Error(`You have ${names.join(' and ')} in stock, but there's no clear place to add it to this listing's options. `
      + 'Add it to the listing on Etsy first.')
  }

  const property_id = ETSY_CUSTOM_PROPERTY_IDS.find(id => id !== products[0].property_values[0].property_id)!
  const frame = (value: string): EtsyPropertyValue =>
    ({ property_id, property_name: 'Frame', scale_id: null, value_ids: [], values: [value] })
  const added: StockPlan['changes'] = []
  const framed = products.map((product, i) => {
    const variant = framedVersion(inventory.products[i])
    const quantity = Math.min(Math.max(variant?.inventory_quantity ?? 0, 0), MAX_QUANTITY)
    const price = variant ? Number(variant.price) : product.offerings[0].price
    if (quantity) added.push({ option: `${etsyOptionName(inventory.products[i])} / Framed`, from: 0, to: quantity, price })
    return {
      sku: variant?.sku ?? '',
      property_values: [...product.property_values, frame('Framed')],
      offerings: product.offerings.map(o => ({ ...o, price, quantity, is_enabled: quantity > 0 })),
    }
  })
  const unframed = products.map(p => ({ ...p, property_values: [...p.property_values, frame('Unframed')] }))
  return { products: [...unframed, ...framed], added }
}

/** Work out what it takes for a listing to have the site's stock counts. Throws if the options don't line up. */
export function inventoryWithSiteStock(inventory: EtsyInventory, variants: SiteVariant[]): StockPlan {
  const matches = new Map(matchOptions(inventory, variants))
  const changes: StockPlan['changes'] = []
  let changed = false
  let total = 0
  const current = editedProducts(inventory, (offering, product) => {
    const variant = matches.get(product)
    // Options that allow backorders can be sold without counting, so Etsy keeps its own number
    if (variant && variant.inventory_policy !== 'continue') {
      const quantity = Math.min(Math.max(variant.inventory_quantity ?? 0, 0), MAX_QUANTITY)
      const is_enabled = offering.is_enabled || quantity > 0
      const from = offering.is_enabled ? offering.quantity : 0
      if (from !== quantity) changes.push({ option: etsyOptionName(product), from, to: quantity })
      if (offering.quantity !== quantity || offering.is_enabled !== is_enabled) changed = true
      Object.assign(offering, { quantity, is_enabled })
    }
    if (offering.is_enabled) total += offering.quantity
  })

  const { products, added } = addFramedOptions(inventory, variants, matches, current)
  changes.push(...added)
  for (const { to } of added) total += to

  // Until Etsy is told that each option has its own count, they can share one
  const countedApart = current[0].property_values.every(p => inventory.quantity_on_property.includes(p.property_id))
  return { update: changed || added.length || !countedApart ? withOnProperty(products, true) : null, changes, total }
}
