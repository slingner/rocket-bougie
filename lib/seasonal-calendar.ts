// The automatic homepage banner calendar: which holiday or season is on right now,
// which artwork it shows, and the last day to order for holiday delivery.
//
// It covers the whole year, so the homepage is always on theme without anyone having to
// remember to update it. Pure date logic, no database: the homepage looks up the products.
//
// Copied from Color In Film, with Rocket Boogie art in the frame instead of film prints.

import {
  CHRISTMAS_BACKGROUND, FALL_BACKGROUND, FATHERS_DAY_BACKGROUND, GROUNDHOG_DAY_BACKGROUND,
  HALLOWEEN_BACKGROUND, JULY_4_BACKGROUND, MOTHERS_DAY_BACKGROUND, NEW_YEAR_BACKGROUND, SPRING_BACKGROUND,
  SUMMER_BACKGROUND, VALENTINES_BACKGROUND, WINTER_BACKGROUND, type BannerBackground,
} from './banner-backgrounds'
import { COLLECTION_BANNERS, type CollectionBannerInfo } from './collection-banners'
import { PRODUCT_BANNERS, type ProductBannerInfo } from './product-banners'

// Worst-case turnaround from the shipping page (app/shipping/page.tsx): "a couple of extra
// days" to pack the order, then up to 7 business days in transit. Update both together.
const PROCESSING_DAYS_MAX = 2
const TRANSIT_DAYS_MAX = 7
const BUSINESS_DAYS_TO_DELIVER = PROCESSING_DAYS_MAX + TRANSIT_DAYS_MAX

// We're in San Francisco, so the banner flips at midnight Pacific rather than at
// midnight UTC (which is late afternoon the day before for shoppers).
const STORE_TIME_ZONE = 'America/Los_Angeles'

// ── Dates ───────────────────────────────────────────────────────────────────
// A "day" is a Date at midnight UTC, used purely as a calendar date.

const day = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d))
const addDays = (date: Date, n: number) => new Date(date.getTime() + n * 86_400_000)

/** The nth given weekday of a month, e.g. the 2nd Sunday of May (weekday 0 = Sunday). */
function nthWeekday(y: number, m: number, weekday: number, n: number) {
  const first = day(y, m, 1)
  return addDays(first, ((weekday - first.getUTCDay() + 7) % 7) + (n - 1) * 7)
}

// Lunar holidays move every year, so their dates are listed here as [month, day]. After the
// last year the banners for them stop showing until more years are added.
const LUNAR_DATES: Record<number, { newYear: [number, number]; midAutumn: [number, number] }> = {
  2027: { newYear: [2, 6], midAutumn: [9, 15] },
  2028: { newYear: [1, 26], midAutumn: [10, 3] },
  2029: { newYear: [2, 13], midAutumn: [9, 22] },
  2030: { newYear: [2, 3], midAutumn: [9, 12] },
  2031: { newYear: [1, 23], midAutumn: [10, 1] },
  2032: { newYear: [2, 11], midAutumn: [9, 19] },
  2033: { newYear: [1, 31], midAutumn: [9, 8] },
  2034: { newYear: [2, 19], midAutumn: [9, 27] },
  2035: { newYear: [2, 8], midAutumn: [9, 16] },
  2036: { newYear: [1, 28], midAutumn: [10, 4] },
  2037: { newYear: [2, 15], midAutumn: [9, 24] },
  2038: { newYear: [2, 4], midAutumn: [9, 13] },
  2039: { newYear: [1, 24], midAutumn: [10, 2] },
  2040: { newYear: [2, 12], midAutumn: [9, 20] },
}

/** The two weeks up to and including a lunar holiday. */
function lunarWindow(y: number, holiday: 'newYear' | 'midAutumn') {
  const dates = LUNAR_DATES[y]
  if (!dates) return null
  const end = day(y, ...dates[holiday])
  return { start: addDays(end, -14), end }
}

/** Last day to order so it arrives the day before `date`, counting only weekdays. */
function orderByDate(date: Date) {
  let d = addDays(date, -1)
  for (let left = BUSINESS_DAYS_TO_DELIVER; left > 0; ) {
    d = addDays(d, -1)
    const weekday = d.getUTCDay()
    if (weekday !== 0 && weekday !== 6) left--
  }
  return d
}

/** Today's calendar date in the store's time zone. */
export function storeToday(now: Date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: STORE_TIME_ZONE, year: 'numeric', month: 'numeric', day: 'numeric',
  }).formatToParts(now)
  const get = (type: string) => Number(parts.find(p => p.type === type)!.value)
  return day(get('year'), get('month'), get('day'))
}

function formatDay(date: Date) {
  return date.toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' })
}

// ── The calendar ────────────────────────────────────────────────────────────

interface Season {
  key: string
  name: string
  // Holidays where people buy gifts or decorations: the banner promises delivery
  // by this date until the order-by day passes.
  deliverBy?: { label: string; date: (y: number) => Date }
  // When the banner shows for season-year `y`. It may start in the previous calendar
  // year (winter, New Year). Null if the date for that year isn't known.
  window: (y: number) => { start: Date; end: Date } | null
  // Holidays beat seasons; higher wins when windows overlap.
  priority: number
  // Artwork to show in the frame, in order. Hidden or deleted products are skipped.
  // Each one has a headline that ties it to the holiday or season.
  art: (Art & { headline: string })[]
  // Room photo behind the art.
  background: BannerBackground
  // Illustrated banner shown in place of the room. The room is the backup if its product is
  // hidden or deleted.
  banner?: ProductBannerInfo
}

// A product and one of its images. Use the flat scan of the art (a portrait print on white,
// logo in the corner), not a photo of the print on a wall. SeasonalBanner crops the scan to
// the print itself, so the scan has to use that standard template. Prints only: cards and
// stickers don't belong in a frame, and landscape art doesn't fit.
interface Art {
  productId: string
  image: string
  madeIn: string // how the original was made, for "Happy Sun, an original ___."
  whiteBorder?: number // extra white around the print, as a fraction of the frame opening
}

const IMAGES = 'https://blrwnsdqucoudycjkjfq.supabase.co/storage/v1/object/public/product-images/products'
const art = (productId: string, file: string, madeIn = 'watercolor and gouache painting'): Art =>
  ({ productId, image: `${IMAGES}/${productId}/${file}`, madeIn })

const CATS_IN_PARIS = art('1b401340-b91a-4556-b8e5-b2efe74f812c', '1772956749010-po8l5ahci2a.png')
// Painted almost to the edge of the paper, so it needs a little more white inside the frame.
const LIBRARY_CAT = { ...art('70abca80-1191-4380-9643-156472c7a082', '1772951887592-t81z5ohiaob.png'), whiteBorder: 0.025 }
const PLANETS = art('d043f6b5-2e6d-456b-a73b-7030621c40e1', '1772944175474-2mro6uas8ox.png')
const UNICORN_IN_SPACE = art('9a160932-1192-4571-b498-ffbcfc2778ae', '1.jpg')
const SLEEPY_BUNS = art('1df2f66d-fb04-40b0-b6c1-a2a344a36607', '1773023357126-40fimmgunu5.png', 'artwork')
const HAPPY_SUN = art('00e5280a-d7e6-441d-a759-282d93c5206e', '1.png')
const POPPY_BUTTERFLY = art('94bec10d-da55-46cb-9dae-148fc8814589', '1.png')
const YOSEMITE_BEARS = art('b8197434-f883-4383-8583-9210c0bcca99', '1772874320341-fropx1583l7.png')
const BIG_SUR = art('554e579b-f448-4474-868a-4526a3f0b154', '1772951710169-oo616by98ah.png')
const HAPPY_MOON = art('dbc0cb06-ecc3-48f2-b034-e41265ff5b20', '1.png')
const SEA_CHANGE = art('79c60e08-f3c4-47e0-9028-01ee1832eecc', '1.png')
const RIVER_OTTERS = art('d2e96eb3-f725-454e-b406-2eae8cbccadb', '1.jpg')
const DIM_SUM = art('55ac3445-fa24-43e8-8928-dd151c8bd3e6', '1.png')
const BAKED_GOODS = art('d697a1ab-f43c-4801-8c12-8fa9b784b1af', '1.png')

const SEASONS: Season[] = [
  // ── Holidays ──
  {
    key: 'christmas',
    name: 'Christmas',
    deliverBy: { label: 'Christmas', date: y => day(y, 12, 25) },
    // Right after Halloween through Christmas Day.
    window: y => ({ start: day(y, 11, 1), end: day(y, 12, 25) }),
    priority: 2,
    art: [
      { ...CATS_IN_PARIS, headline: 'Have a merry little night in Paris' },
      { ...LIBRARY_CAT, headline: 'Not a creature is stirring' },
    ],
    background: CHRISTMAS_BACKGROUND,
  },
  {
    key: 'new-year',
    name: "New Year's",
    window: y => ({ start: day(y - 1, 12, 26), end: day(y, 1, 9) }),
    priority: 2,
    art: [
      { ...PLANETS, headline: "Here's to another trip around the sun" },
      { ...UNICORN_IN_SPACE, headline: 'Leap into the new year' },
    ],
    background: NEW_YEAR_BACKGROUND,
  },
  {
    key: 'valentines',
    name: "Valentine's Day",
    deliverBy: { label: "Valentine's Day", date: y => day(y, 2, 14) },
    window: y => ({ start: day(y, 1, 10), end: day(y, 2, 14) }),
    priority: 2,
    art: [
      { ...SLEEPY_BUNS, headline: 'For your favorite snuggler' },
    ],
    background: VALENTINES_BACKGROUND,
    banner: PRODUCT_BANNERS.heart,
  },
  {
    key: 'groundhog-day',
    name: 'Groundhog Day',
    // Just the day itself, because people are still ordering for Valentine's Day.
    window: y => ({ start: day(y, 2, 2), end: day(y, 2, 2) }),
    priority: 3,
    art: [
      { ...HAPPY_SUN, headline: "We're rooting for an early spring" },
    ],
    background: GROUNDHOG_DAY_BACKGROUND,
  },
  {
    key: 'lunar-new-year',
    name: 'Lunar New Year',
    window: y => {
      const window = lunarWindow(y, 'newYear')
      if (!window) return null
      const { start, end } = window
      const valentines = day(y, 2, 14)
      const orderBy = orderByDate(valentines)
      // After Valentine's Day: wait until it's over.
      if (end > valentines) return { start: addDays(valentines, 1), end }
      // Just before it: wait until the last day to order for it, but always show at least 4 days.
      if (end > orderBy) return { start: new Date(Math.min(+addDays(orderBy, 1), +addDays(end, -3))), end }
      return { start, end }
    },
    priority: 4,
    art: [
      { ...DIM_SUM, headline: 'Start the new year with dim sum' },
      { ...BAKED_GOODS, headline: "Here's to a sweet new year" },
    ],
    background: WINTER_BACKGROUND,
    banner: PRODUCT_BANNERS['lunar-new-year'],
  },
  {
    key: 'mothers-day',
    name: "Mother's Day",
    deliverBy: { label: "Mother's Day", date: y => nthWeekday(y, 5, 0, 2) },
    window: y => ({ start: addDays(nthWeekday(y, 5, 0, 2), -35), end: nthWeekday(y, 5, 0, 2) }),
    priority: 2,
    art: [
      { ...POPPY_BUTTERFLY, headline: "Flowers for Mom that won't wilt" },
      { ...BAKED_GOODS, headline: 'Something sweet for Mom' },
    ],
    background: MOTHERS_DAY_BACKGROUND,
    banner: PRODUCT_BANNERS.mom,
  },
  {
    key: 'aapi-heritage-month',
    name: 'AAPI Heritage Month',
    // May, once Mother's Day is over.
    window: y => ({ start: addDays(nthWeekday(y, 5, 0, 2), 1), end: day(y, 5, 31) }),
    priority: 3,
    art: [
      { ...DIM_SUM, headline: 'An AAPI Heritage Month feast' },
      { ...BAKED_GOODS, headline: 'AAPI Heritage Month, fresh from the bakery' },
    ],
    background: SPRING_BACKGROUND,
    banner: PRODUCT_BANNERS['dim-sum-pack'],
  },
  {
    key: 'fathers-day',
    name: "Father's Day",
    deliverBy: { label: "Father's Day", date: y => nthWeekday(y, 6, 0, 3) },
    window: y => ({ start: addDays(nthWeekday(y, 6, 0, 3), -35), end: nthWeekday(y, 6, 0, 3) }),
    priority: 2,
    art: [
      { ...YOSEMITE_BEARS, headline: 'For the papa bear' },
      { ...RIVER_OTTERS, headline: "For dads who'd rather be outside" },
    ],
    background: FATHERS_DAY_BACKGROUND,
    // The same banner takes its turn the rest of the year under its own name.
    banner: {
      ...PRODUCT_BANNERS['muir-woods'],
      headline: "For dads who'd rather be outside",
      line: 'River Otters at Muir Woods, an original watercolor and gouache painting.',
    },
  },
  {
    key: 'july-4',
    name: 'Fourth of July',
    window: y => ({ start: day(y, 6, 26), end: day(y, 7, 4) }),
    priority: 2,
    art: [
      { ...BIG_SUR, headline: 'From sea to shining sea' },
    ],
    background: JULY_4_BACKGROUND,
  },
  {
    key: 'mid-autumn',
    name: 'Mid-Autumn Festival',
    window: y => lunarWindow(y, 'midAutumn'),
    priority: 3,
    art: [
      { ...HAPPY_MOON, headline: 'Happy Moon Festival' },
    ],
    background: FALL_BACKGROUND,
    banner: PRODUCT_BANNERS['moon-rabbit'],
  },
  {
    key: 'halloween',
    name: 'Halloween',
    // People decorate for it, so delivery matters.
    deliverBy: { label: 'Halloween', date: y => day(y, 10, 31) },
    window: y => ({ start: day(y, 9, 22), end: day(y, 10, 31) }),
    priority: 2,
    art: [
      { ...HAPPY_MOON, headline: 'Stay up late for Halloween' },
      { ...LIBRARY_CAT, headline: 'The coziest place to hide from ghosts' },
    ],
    background: HALLOWEEN_BACKGROUND,
  },

  // ── Seasons (cover the whole year, so there's always something on theme) ──
  {
    key: 'winter',
    name: 'Winter',
    window: y => ({ start: day(y - 1, 12, 1), end: addDays(day(y, 3, 1), -1) }),
    priority: 1,
    art: [
      { ...YOSEMITE_BEARS, headline: 'Too pretty to hibernate' },
      { ...SLEEPY_BUNS, headline: 'Snuggle season is here' },
      { ...HAPPY_MOON, headline: 'For the long winter nights' },
    ],
    background: WINTER_BACKGROUND,
  },
  {
    key: 'spring',
    name: 'Spring',
    window: y => ({ start: day(y, 3, 1), end: day(y, 5, 31) }),
    priority: 1,
    art: [
      { ...POPPY_BUTTERFLY, headline: 'Spring is in full bloom' },
      { ...BAKED_GOODS, headline: 'Spring is on the rise' },
    ],
    background: SPRING_BACKGROUND,
    banner: PRODUCT_BANNERS.poppy,
  },
  {
    key: 'summer',
    name: 'Summer',
    window: y => ({ start: day(y, 6, 1), end: day(y, 8, 31) }),
    priority: 1,
    art: [
      { ...SEA_CHANGE, headline: 'Spend the summer by the sea' },
      { ...BIG_SUR, headline: 'Take the coast road this summer' },
      { ...HAPPY_SUN, headline: 'Hello, sunshine' },
    ],
    background: SUMMER_BACKGROUND,
    banner: PRODUCT_BANNERS['cali-bear'],
  },
  {
    key: 'fall',
    name: 'Fall',
    window: y => ({ start: day(y, 9, 1), end: day(y, 11, 30) }),
    priority: 1,
    art: [
      { ...DIM_SUM, headline: 'Fall is for gathering around the table' },
      { ...BAKED_GOODS, headline: 'It smells like fall in here' },
      { ...LIBRARY_CAT, headline: 'Fall is for curling up with a book' },
    ],
    background: FALL_BACKGROUND,
  },
]

// ── Picking ─────────────────────────────────────────────────────────────────

export interface ActiveSeason {
  season: Season
  orderBy: Date | null   // last day to order for holiday delivery, while it's still ahead
}

/** The holiday or season showing on `today` (a storeToday() date). */
export function activeSeason(today: Date): ActiveSeason | null {
  const y = today.getUTCFullYear()
  let best: ActiveSeason | null = null
  for (const season of SEASONS) {
    // Next year's occurrence covers windows that start in December (winter, New Year).
    for (const year of [y, y + 1]) {
      const cutoff = season.deliverBy ? orderByDate(season.deliverBy.date(year)) : null
      const window = season.window(year)
      if (!window || today < window.start || today > window.end) continue
      if (best && best.season.priority >= season.priority) continue
      best = { season, orderBy: cutoff && today <= cutoff ? cutoff : null }
    }
  }
  return best
}

// The banners that take turns when no holiday is on. Collections are groups of prints, and
// the rest are single products and sticker packs.
type Illustrated = { collection: CollectionBannerInfo; product?: never } | { product: ProductBannerInfo; collection?: never }

const [DIM_SUM_BANNER, SUN_MOON_BANNER, CATS_BANNER, CALIFORNIA_BANNER, CITIES_BANNER] = COLLECTION_BANNERS.map(collection => ({ collection }))
const OFF_TIME_BANNERS: Illustrated[] = [
  DIM_SUM_BANNER, { product: PRODUCT_BANNERS['san-francisco'] }, SUN_MOON_BANNER,
  { product: PRODUCT_BANNERS['white-rabbit'] }, { product: PRODUCT_BANNERS['muir-woods'] }, CATS_BANNER,
  { product: PRODUCT_BANNERS['cable-car'] }, CALIFORNIA_BANNER, CITIES_BANNER,
]

const TURN_DAYS = 3

/**
 * The illustrated banner to show on `today`, or null to show the holiday or season's room.
 * Holidays always show their own. The rest of the year, the season's banner and the off-time
 * banners take turns, changing every few days.
 */
export function illustratedBanner(today: Date, active: ActiveSeason | null): Illustrated | null {
  const turn = Math.floor(today.getTime() / 86_400_000 / TURN_DAYS)
  const seasonsTurn = turn % 2 === 0 || (active && active.season.priority > 1)
  if (!seasonsTurn) return OFF_TIME_BANNERS[((turn - 1) / 2) % OFF_TIME_BANNERS.length]
  return active?.season.banner ? { product: active.season.banner } : null
}

export function deliveryNote(active: ActiveSeason) {
  if (!active.orderBy || !active.season.deliverBy) return null
  return `Order by ${formatDay(active.orderBy)} for delivery by ${active.season.deliverBy.label}.`
}
