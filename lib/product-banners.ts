// Illustrated homepage banners for stickers, cards and mini prints. Some belong to a holiday
// or season (see `banner` in lib/seasonal-calendar.ts) and the rest take turns with the
// collection banners.
//
// Most are a finished still, one for desktop (2:1) and one for phones. The dogs and the cable
// car move when the page loads, so theirs are separate cutouts placed by ProductBanner, which
// also has the position of the words for each key.

export interface ProductBannerInfo {
  key: 'heart' | 'mom' | 'cat' | 'bear' | 'safari' | 'dogs' | 'cable-car' | 'hedgehogs'
  image?: string // public/banners/<image>-desktop.webp and -phone.webp
  headline: string
  // The lettering in the picture is the headline, so ours is only for screen readers.
  headlineInArt?: boolean
  line: string
  links: { label: string; productId?: string; href?: string }[]
  // Cutouts that are each their own link: public/banners/<image>.webp
  cutouts?: { image: string; productId: string }[]
}

export const PRODUCT_BANNERS = {
  heart: {
    key: 'heart',
    image: 'i-love-you-heart',
    headline: 'I Love You Heart Card',
    headlineInArt: true,
    line: 'Printed, scored and packed by hand in our San Francisco studio.',
    links: [{ label: 'Shop the card', productId: '0ed6cf99-9dac-4ba0-817e-7fe79f30b25b' }],
  },
  mom: {
    key: 'mom',
    image: 'mothers-day-card',
    headline: 'MOM Mother’s Day Card',
    headlineInArt: true,
    line: 'A card spelled out in flowers, blank inside.',
    links: [{ label: 'Shop the card', productId: '640ae1dc-a5e8-4460-89a7-610ab6375b63' }],
  },
  cat: {
    key: 'cat',
    image: 'black-cat',
    headline: 'Black Cat',
    line: 'A vinyl sticker, cut and laminated by hand in our studio.',
    links: [{ label: 'Shop the sticker', productId: 'e6e4caaa-c0b4-4344-9fe5-4727983a7c25' }],
  },
  bear: {
    key: 'bear',
    image: 'ice-cream-bear',
    headline: 'Ice Cream Bear',
    line: 'A greeting card and a vinyl sticker.',
    links: [
      { label: 'Shop the card', productId: '89a15978-bf38-428b-9fc1-529c5313533c' },
      { label: 'Shop the sticker', productId: 'd6d101c4-d4e4-41d3-af14-d93c31da2088' },
    ],
  },
  safari: {
    key: 'safari',
    image: 'safari-animals',
    headline: 'Safari Animals',
    line: 'Five vinyl stickers in one pack.',
    links: [{ label: 'Shop the pack', productId: '5caf2143-a9c3-4ff5-b5c0-a73a55abb494' }],
  },
  dogs: {
    key: 'dogs',
    headline: 'Dogs',
    line: 'Vinyl stickers, cut and laminated by hand.',
    links: [{ label: 'Shop all pets', href: '/shop?collection=pets' }],
    // Back to front
    cutouts: [
      { image: 'poodle', productId: 'a9dc3b0c-f85f-4242-8682-841227e0ab22' },
      { image: 'shiba', productId: 'b1653475-cab1-4e57-8532-00eefad5cc90' },
      { image: 'klee-kai', productId: 'e87b8976-f754-45cd-8f92-8788e60bf206' },
      { image: 'golden', productId: '9fee556d-66a1-435f-8160-7db22b602b25' },
      { image: 'frenchie', productId: '205832e4-113d-4efe-936c-e6bf3ec97a5a' },
    ],
  },
  'cable-car': {
    key: 'cable-car',
    headline: 'San Francisco Cable Car',
    line: 'A vinyl sticker, cut and laminated by hand in our San Francisco studio.',
    links: [{ label: 'Shop the sticker', productId: '1ef8ad45-6987-4570-8821-14362eb80fe9' }],
    cutouts: [{ image: 'cable-car', productId: '1ef8ad45-6987-4570-8821-14362eb80fe9' }],
  },
  hedgehogs: {
    key: 'hedgehogs',
    image: 'happy-hedgehogs',
    headline: 'Happy Hedgehogs',
    line: 'A mini print to frame, or a postcard to mail.',
    links: [{ label: 'Shop the mini print', productId: '0d9bf02f-1316-4c91-93de-b01ba0110947' }],
  },
} satisfies Record<ProductBannerInfo['key'], ProductBannerInfo>

export function bannerProductIds(banner: ProductBannerInfo) {
  return [...banner.links, ...(banner.cutouts ?? [])].flatMap(l => l.productId ?? [])
}
