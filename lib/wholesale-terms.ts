// The terms and colors shared by the wholesale page and the catalog PDF

export const TERMS = [
  { label: 'Minimums', lines: ['First order $150', 'Reorders $100'] },
  { label: 'Case packs', lines: ['Stickers and cards, 6 each', 'Prints and mini prints, 4 each', 'Sticker packs, 4 each'] },
  { label: 'Shipping', lines: ['Orders ship in 7 to 10 days', 'U.S. addresses only'] },
  { label: 'Payment', lines: ['Credit card by Stripe invoice', 'Paid before shipping'] },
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
