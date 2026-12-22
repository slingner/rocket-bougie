// Illustrated homepage banners for stickers, cards and mini prints. Some belong to a holiday
// or season (see `banner` in lib/seasonal-calendar.ts) and the rest take turns with the
// collection banners.
//
// Most are a finished still, one for desktop (2:1) and one for phones. The cable car moves when
// the page loads, so it's a separate cutout placed by ProductBanner, which also has the
// position of the words for each key.

export interface ProductBannerInfo {
  key: 'heart' | 'mom' | 'bear' | 'cable-car' | 'hedgehogs'
  image?: string // public/banners/<image>-desktop.webp and -phone.webp
  headline: string
  // The lettering in the picture is the headline, so ours is only for screen readers.
  headlineInArt?: boolean
  line: string
  links: { label: string; productId: string }[]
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
  'cable-car': {
    key: 'cable-car',
    headline: 'San Francisco Cable Car',
    line: 'A vinyl sticker, cut and laminated by hand in the San Francisco Bay Area.',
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
  return [...banner.links, ...(banner.cutouts ?? [])].map(l => l.productId)
}
