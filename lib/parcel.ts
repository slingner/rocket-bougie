// The package a label is bought for: weight plus outer box/envelope size.
export type Parcel = {
  weightLb: number
  lengthIn: number
  widthIn: number
  heightIn: number
  parcelType: string // one of PARCEL_TYPES
}

// Same choices as the shipping profile editor
export const PARCEL_TYPES = [
  { value: 'LGENV', label: 'Large envelope' },
  { value: 'FLAT', label: 'Flat' },
  { value: 'PKG', label: 'Box' },
]

/** Envelopes and flats only get Pitney Bowes rates (Shippo is hidden for them). */
export function isEnvelopeType(parcelType: string): boolean {
  return parcelType !== 'PKG'
}

type ProfileLike = {
  name: string
  pounds: number | string | null
  length_in: number | string | null
  width_in: number | string | null
  height_in: number | string | null
  parcel_type: string | null
}

type ItemLike = {
  title: string
  quantity: number
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  product_variants?: any
}

export type ParcelItem = { title: string; quantity: number; profileName: string | null; pounds: number }

export type DefaultParcel = Parcel & {
  usingFallback: boolean
  anyUnassigned: boolean
  items: ParcelItem[]
}

const FALLBACK: Parcel = { weightLb: 0.5, lengthIn: 12, widthIn: 9, heightIn: 0.5, parcelType: 'LGENV' }

/**
 * Suggest a package for an order from its items' shipping profiles.
 *
 * Everything goes in one container, so:
 * - weight is the sum of every item's weight
 * - if any item needs a box, the order ships in the biggest box needed
 * - otherwise it ships in the biggest envelope needed (largest length × width)
 *
 * This is only a starting point. The admin can change any value before buying.
 */
export function defaultParcelForItems(items: ItemLike[]): DefaultParcel {
  let weightLb = 0
  let biggest: ProfileLike | null = null
  let anyPackage = false
  let anyUnassigned = false
  const breakdown: ParcelItem[] = []

  for (const item of items) {
    const profile: ProfileLike | null = item.product_variants?.shipping_profiles ?? null
    if (profile && Number(profile.pounds) > 0) {
      const lbs = Number(profile.pounds)
      weightLb += lbs * item.quantity
      const isPackage = profile.parcel_type === 'PKG'
      const area = Number(profile.length_in ?? 0) * Number(profile.width_in ?? 0)
      const biggestArea = biggest ? Number(biggest.length_in ?? 0) * Number(biggest.width_in ?? 0) : -1
      // A box always beats an envelope; otherwise the larger one wins
      if ((isPackage && !anyPackage) || (isPackage === anyPackage && area > biggestArea)) biggest = profile
      if (isPackage) anyPackage = true
      breakdown.push({ title: item.title, quantity: item.quantity, profileName: profile.name, pounds: lbs })
    } else {
      anyUnassigned = true
      breakdown.push({ title: item.title, quantity: item.quantity, profileName: null, pounds: 0 })
    }
  }

  if (!biggest || weightLb === 0) {
    return { ...FALLBACK, usingFallback: true, anyUnassigned, items: breakdown }
  }

  return {
    weightLb: Math.round(weightLb * 100) / 100,
    lengthIn: Number(biggest.length_in ?? 0),
    widthIn: Number(biggest.width_in ?? 0),
    heightIn: Number(biggest.height_in ?? 0),
    parcelType: anyPackage ? 'PKG' : (biggest.parcel_type ?? 'LGENV'),
    usingFallback: false,
    anyUnassigned,
    items: breakdown,
  }
}

/** Check a parcel sent from the browser. Returns null if anything is missing or not a positive number. */
export function parseParcel(input: unknown): Parcel | null {
  if (!input || typeof input !== 'object') return null
  const p = input as Record<string, unknown>
  const nums = [p.weightLb, p.lengthIn, p.widthIn, p.heightIn].map(Number)
  if (nums.some(n => !Number.isFinite(n) || n <= 0)) return null
  const parcelType = String(p.parcelType)
  if (!PARCEL_TYPES.some(t => t.value === parcelType)) return null
  const [weightLb, lengthIn, widthIn, heightIn] = nums
  return { weightLb, lengthIn, widthIn, heightIn, parcelType }
}

/** Public tracking page for a carrier's tracking number. */
export function trackingUrlFor(carrier: string, trackingNumber: string): string {
  const n = encodeURIComponent(trackingNumber)
  switch (carrier.toUpperCase()) {
    case 'UPS': return `https://www.ups.com/track?tracknum=${n}`
    case 'FEDEX': return `https://www.fedex.com/fedextrack/?trknbr=${n}`
    default: return `https://tools.usps.com/go/TrackConfirmAction?tLabels=${n}`
  }
}
