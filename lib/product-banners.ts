// Illustrated homepage banners for stickers, cards and mini prints. Some belong to a holiday
// or season (see `banner` in lib/seasonal-calendar.ts) and the rest take turns with the
// collection banners.
//
// Most are a finished still, one for desktop (2:1) and one for phones. The cable car moves when
// the page loads, so it's a separate cutout placed by ProductBanner, which also has the
// position of the words for each key.

export interface ProductBannerInfo {
  key: 'heart' | 'mom' | 'cable-car' | 'lunar-new-year' | 'white-rabbit' | 'moon-rabbit' | 'dim-sum-pack'
    | 'san-francisco' | 'poppy' | 'cali-bear' | 'muir-woods'
  image?: string // public/banners/<image>-desktop.webp and -phone.webp
  headline: string
  // The lettering in the picture is the headline, so ours is only for screen readers.
  headlineInArt?: boolean
  line: string
  // To a product, or to a collection page.
  link: { label: string; productId: string; href?: never } | { label: string; href: string; productId?: never }
  // Other products in the picture. The banner is skipped if any product in it is hidden.
  alsoShows?: string[]
  // Cutouts that are each their own link: public/banners/<image>.webp
  cutouts?: { image: string; productId: string }[]
}

export const PRODUCT_BANNERS = {
  heart: {
    key: 'heart',
    image: 'i-love-you-heart',
    headline: 'I Love You Heart Card',
    headlineInArt: true,
    line: 'Printed, scored and packed by hand in the San Francisco Bay Area.',
    link: { label: 'Shop the card', productId: '0ed6cf99-9dac-4ba0-817e-7fe79f30b25b' },
  },
  mom: {
    key: 'mom',
    image: 'mothers-day-card',
    headline: 'MOM Mother’s Day Card',
    headlineInArt: true,
    line: 'A card spelled out in flowers, blank inside.',
    link: { label: 'Shop the card', productId: '640ae1dc-a5e8-4460-89a7-610ab6375b63' },
  },
  'cable-car': {
    key: 'cable-car',
    headline: 'San Francisco Cable Car',
    line: 'A vinyl sticker, cut and laminated by hand in the San Francisco Bay Area.',
    link: { label: 'Shop the sticker', productId: '1ef8ad45-6987-4570-8821-14362eb80fe9' },
    cutouts: [{ image: 'cable-car', productId: '1ef8ad45-6987-4570-8821-14362eb80fe9' }],
  },
  'lunar-new-year': {
    key: 'lunar-new-year',
    image: 'lunar-new-year',
    headline: 'Lunar New Year',
    line: 'Dim sum and Chinese bakery stickers and prints.',
    link: { label: 'Shop AAPI art', href: '/shop?collection=aapi' },
    // The bao, the egg tart, and the pack with the siu mai
    alsoShows: [
      '6eeb15be-5e57-4c83-9e5e-283dc6e74a9c', 'de8be855-a5de-4529-81c8-464c57e8480c', 'fa70f0d5-4e33-42d5-a902-5a86cc8e4de1',
    ],
  },
  'white-rabbit': {
    key: 'white-rabbit',
    image: 'white-rabbit',
    headline: 'White Rabbit Bunny Bedtime',
    line: 'A vinyl sticker and a mini print.',
    link: { label: 'Shop the sticker', productId: '99aab9ef-7242-4ee2-b8a1-d1f5fd68398a' },
  },
  'moon-rabbit': {
    key: 'moon-rabbit',
    image: 'moon-rabbit',
    headline: 'Moon Rabbit',
    line: 'A vinyl sticker for the Mid-Autumn Festival.',
    link: { label: 'Shop the sticker', productId: 'd533cd17-49ea-4ac8-bcc3-07f02757ecf3' },
  },
  'dim-sum-pack': {
    key: 'dim-sum-pack',
    image: 'dim-sum-pack',
    headline: 'Dim Sum Sticker Pack',
    line: 'Chicken claw, har gow, siu mai, cheung fun and custard tart.',
    link: { label: 'Shop the pack', productId: 'fa70f0d5-4e33-42d5-a902-5a86cc8e4de1' },
  },
  'san-francisco': {
    key: 'san-francisco',
    image: 'san-francisco',
    headline: 'San Francisco Stickers',
    line: 'The Golden Gate, Karl the Fog, Twin Peaks, a cable car and Dolores Park.',
    link: { label: 'Shop the pack', productId: '299ca561-83b6-4df4-bd07-b2744d6d5af2' },
  },
  poppy: {
    key: 'poppy',
    image: 'poppy-butterfly',
    headline: 'Poppy + Butterfly',
    line: 'An original watercolor and gouache painting.',
    link: { label: 'Shop the print', productId: '94bec10d-da55-46cb-9dae-148fc8814589' },
  },
  'cali-bear': {
    key: 'cali-bear',
    image: 'cali-bear',
    headline: 'Cali Bear',
    line: 'A vinyl sticker, a mini print and a full-size print.',
    link: { label: 'Shop the print', productId: 'b220103c-7133-410b-89a7-381e9fc7a873' },
  },
  'muir-woods': {
    key: 'muir-woods',
    image: 'muir-woods',
    headline: 'River Otters at Muir Woods',
    line: 'An original watercolor and gouache painting.',
    link: { label: 'Shop the print', productId: 'd2e96eb3-f725-454e-b406-2eae8cbccadb' },
  },
} satisfies Record<ProductBannerInfo['key'], ProductBannerInfo>

/** Every product the banner links to or shows. */
export function bannerProductIds(banner: ProductBannerInfo) {
  return [
    ...(banner.link.productId ? [banner.link.productId] : []),
    ...(banner.alsoShows ?? []),
    ...(banner.cutouts ?? []).map(c => c.productId),
  ]
}
