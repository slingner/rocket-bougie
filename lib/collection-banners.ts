// Illustrated homepage banners, each for a small group of prints that go together. They take
// turns with the regular season's room banner when no holiday is on (see
// lib/seasonal-calendar.ts).
//
// The picture is a finished still, one for desktop (2:1) and one for phones. California is
// built from its three paintings instead, so visitors can open each one. The words and links
// are real text laid over the top by CollectionBanner, which has the position for each key.

export interface CollectionBannerInfo {
  key: 'sun-moon' | 'dim-sum' | 'cats' | 'california' | 'cities'
  image?: string // public/collections/<image>-desktop.webp and -phone.webp
  // Shown as the big heading. Banners split into two halves have none: each half has its
  // print's own name.
  headline?: string
  // In order, left to right (top to bottom on phones). The banner is skipped if any of
  // these is hidden or deleted.
  // `panel` is the print's painting, for banners built from panels.
  prints: { productId: string; label: string; panel?: string }[]
}

export const COLLECTION_BANNERS: CollectionBannerInfo[] = [
  {
    key: 'dim-sum',
    image: 'dim-sum-baked-goods',
    headline: 'Dim Sum Crew and Chinese Baked Goods',
    prints: [
      { productId: '55ac3445-fa24-43e8-8928-dd151c8bd3e6', label: 'Dim sum' },
      { productId: 'd697a1ab-f43c-4801-8c12-8fa9b784b1af', label: 'Baked goods' },
    ],
  },
  {
    key: 'sun-moon',
    image: 'happy-sun-moon',
    prints: [
      { productId: '00e5280a-d7e6-441d-a759-282d93c5206e', label: 'Happy Sun' },
      { productId: 'dbc0cb06-ecc3-48f2-b034-e41265ff5b20', label: 'Happy Moon' },
    ],
  },
  {
    key: 'cats',
    image: 'cats',
    headline: 'Cats in Kyoto, Florence, and Paris',
    prints: [
      { productId: '78e7ab6e-42b1-4449-8569-9b0f9e2c6c79', label: 'Kyoto' },
      { productId: '3db37e75-7003-44bc-9690-744451752626', label: 'Florence' },
      { productId: '1b401340-b91a-4556-b8e5-b2efe74f812c', label: 'Paris' },
    ],
  },
  {
    key: 'california',
    headline: 'Big Sur, Yosemite, and Muir Woods',
    prints: [
      { productId: '554e579b-f448-4474-868a-4526a3f0b154', label: 'Big Sur', panel: '/collections/california-big-sur.webp' },
      { productId: 'b8197434-f883-4383-8583-9210c0bcca99', label: 'Yosemite', panel: '/collections/california-yosemite.webp' },
      { productId: 'd2e96eb3-f725-454e-b406-2eae8cbccadb', label: 'Muir Woods', panel: '/collections/california-muir-woods.webp' },
    ],
  },
  {
    key: 'cities',
    image: 'san-francisco-los-angeles',
    prints: [
      { productId: 'c03dd33e-f35f-48c1-925b-f6daf5446fea', label: 'San Francisco' },
      { productId: '08953752-927b-4692-ad61-92c315b5c42e', label: 'Los Angeles' },
    ],
  },
]
