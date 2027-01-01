// The terms and colors shared by the wholesale page and the catalog PDF

/** A line can have a bold start, as in "Stickers & Cards: Case of 6", where the rest is in italics. */
export const TERMS: { label: string; lines: { bold?: string; text: string }[] }[] = [
  { label: 'Minimums', lines: [{ text: 'First order $150' }, { text: 'Reorders $100' }] },
  {
    label: 'Case packs',
    lines: [
      { bold: 'Stickers & Cards:', text: 'Case of 6' },
      { bold: 'Prints & Mini Prints:', text: 'Case of 4' },
      { bold: 'Sticker Packs:', text: 'Case of 4' },
    ],
  },
  { label: 'Shipping', lines: [{ text: 'Orders ship in 7 to 10 days' }, { text: 'U.S. addresses only' }] },
  { label: 'Payment', lines: [{ text: 'Credit card by Stripe invoice' }, { text: 'Paid before shipping' }] },
]

// Same as each section's strip in components/DealBanner.tsx
export const SECTION_COLORS: Record<string, { background: string; color: string }> = {
  stickers: { background: '#F9B7C4', color: '#4A0F1C' },
  'sticker-packs': { background: '#CDB4F0', color: '#35184F' },
  prints: { background: '#8FD6EE', color: '#17324A' },
  'mini-prints': { background: '#FFD648', color: '#1D3F8F' },
  cards: { background: '#17806A', color: '#FFF4DC' },
  more: { background: '#FF7F6B', color: '#0A2F72' },
}
