import Link from 'next/link'
import type { ProductBannerInfo } from '@/lib/product-banners'

interface ProductBannerProps {
  banner: ProductBannerInfo
  // Product handles by product id.
  handles: Record<string, string>
  // Order-by date before gift holidays. Shown in place of the usual line.
  note?: string | null
}

// Sizes are in cqw (1% of the banner's width), so the words and cutouts keep their place at
// every screen size. Phones get their own picture and layout.
const CSS = `
.product-banner {
  position: relative; overflow: hidden; width: 100%; aspect-ratio: 2; container-type: inline-size;
  font-family: var(--font-instrument-sans), sans-serif;
}
.product-banner a { color: inherit; text-decoration: none; }
.product-banner-picture, .product-banner-picture img { position: absolute; inset: 0; width: 100%; height: 100%; }
.product-banner-text { position: absolute; z-index: 3; display: flex; flex-direction: column; align-items: flex-start; pointer-events: none; }
.product-banner h2 {
  font-family: var(--font-instrument-serif), Georgia, serif;
  font-weight: 400; font-size: 7.6cqw; line-height: 0.92; letter-spacing: -0.03em; margin: 0; text-wrap: balance;
}
.product-banner p { font-size: max(14px, 1.3cqw); line-height: 1.45; margin: 1.6cqw 0 1.7cqw; max-width: 27cqw; text-wrap: balance; }
.product-banner-cta {
  pointer-events: auto; font-weight: 600; font-size: max(14px, 1.2cqw); white-space: nowrap;
  border-bottom: 1.5px solid; padding-bottom: 0.12em; transition: opacity 0.2s;
}
.product-banner-cta:hover { opacity: 0.65; }

.pb-heart { background: #F9B7C4; color: #1A0A0D; }
.pb-heart .product-banner-text { left: 6cqw; top: 25.5cqw; width: 34cqw; }
.pb-heart p { margin-top: 0; }
.pb-mom { background: #BFE3EC; color: #2E3A33; }
.pb-mom .product-banner-text { left: 0; right: 0; top: 39.6cqw; align-items: center; text-align: center; }
.pb-mom p { margin: 0 0 1.1cqw; max-width: none; }

.pb-lunar-new-year { background: #D3261C; color: #FFE9B8; }
.pb-dim-sum-pack { background: #17806A; color: #FFF4DC; }
.pb-poppy { background: #F8E3EC; color: #3A2A1C; }
.pb-cali-bear { background: #8CCFDD; color: #3B2116; }
.pb-lunar-new-year .product-banner-text, .pb-dim-sum-pack .product-banner-text,
.pb-poppy .product-banner-text, .pb-cali-bear .product-banner-text { left: 6cqw; top: 6cqw; width: 42cqw; }
.pb-poppy .product-banner-text, .pb-cali-bear .product-banner-text { width: 31cqw; }
.pb-white-rabbit { background: #FFD648; color: #1D3F8F; }
.pb-moon-rabbit { background: #093D82; color: #F3EBB0; }
.pb-muir-woods { background: #F6E58A; color: #2C2A12; }
.pb-white-rabbit .product-banner-text, .pb-moon-rabbit .product-banner-text,
.pb-muir-woods .product-banner-text { left: 6cqw; top: 0; bottom: 0; width: 38cqw; justify-content: center; }
.pb-san-francisco { background: #8FD6EE; color: #17324A; }
.pb-san-francisco .product-banner-text { left: 0; right: 0; top: 2cqw; align-items: center; text-align: center; }
.pb-san-francisco p { margin: 1cqw 0 0.8cqw; max-width: none; }

/* Cutouts: the link sets the place, the picture inside it moves */
.product-banner-cutout { position: absolute; }
.product-banner-cutout img { display: block; width: 100%; height: auto; filter: drop-shadow(0 0.25cqw 0.5cqw rgba(40,20,0,0.22)); }

/* The hill is a band across the banner, and the car rolls a little way up it and stops */
.pb-cable-car {
  color: #FFF6E4;
  background: #2E8FC4;
}
.pb-cable-car::before, .pb-cable-car::after { content: ''; position: absolute; inset: 0; }
.pb-cable-car::before { background: #C94B24; clip-path: polygon(0 54%, 100% 96.5%, 100% 100%, 0 100%); }
.pb-cable-car::after { background: #F6C443; clip-path: polygon(0 56.1%, 100% 98.6%, 100% 100%, 0 100%); }
.pb-cable-car .product-banner-text { left: 62cqw; top: 6cqw; width: 36cqw; }
.cutout-cable-car { z-index: 2; left: 3cqw; top: 7.4cqw; width: 53cqw; transform: rotate(12deg); }
.cutout-cable-car img { animation: carUp 2.4s cubic-bezier(0.2, 0.6, 0.2, 1) backwards; }
@keyframes carUp { from { transform: translateX(4cqw); } }

@media (prefers-reduced-motion: reduce) {
  .product-banner-cutout img { animation: none !important; }
}
@media (max-width: 700px) {
  .product-banner { aspect-ratio: 3 / 4.4; }
  .product-banner h2 { font-size: 14.6cqw; }
  .product-banner p { font-size: 15px; margin: 3cqw 0 3.4cqw; max-width: 74cqw; }
  .product-banner-cta { font-size: 15px; }
  .product-banner .product-banner-text { left: 7cqw; right: auto; top: 8cqw; bottom: auto; width: 84cqw; }
  .pb-heart .product-banner-text { top: 34cqw; }
  .pb-heart p { margin-top: 0; }
  .pb-mom .product-banner-text { left: 0; width: 100%; top: 124cqw; }
  .pb-mom p { margin: 0 0 2.4cqw; font-size: 14px; max-width: none; }
  .pb-san-francisco .product-banner-text { align-items: center; }
  .pb-san-francisco p { margin: 3cqw 0 3.4cqw; max-width: 80cqw; }
  .cutout-cable-car { left: 2cqw; top: 69cqw; width: 97cqw; }
  .pb-cable-car::before { clip-path: polygon(0 76.5%, 100% 91%, 100% 100%, 0 100%); }
  .pb-cable-car::after { clip-path: polygon(0 77.7%, 100% 92.2%, 100% 100%, 0 100%); }
}
/* The smallest phones: the pictures shrink but the text can't, so tighten it */
@media (max-width: 350px) {
  .product-banner p, .product-banner-cta { font-size: 13px; }
  .pb-mom p { font-size: 12px; }
}
`

export default function ProductBanner({ banner, handles, note }: ProductBannerProps) {
  const href = banner.link.href ?? `/products/${handles[banner.link.productId]}`

  return (
    <section className={`product-banner pb-${banner.key}`}>
      <style>{CSS}</style>
      {banner.image && (
        // The words have the same link, so this one is only for clicking on the picture
        <Link className="product-banner-picture" href={href} tabIndex={-1} aria-hidden>
          <picture>
            <source media="(max-width: 700px)" srcSet={`/banners/${banner.image}-phone.webp`} />
            <img src={`/banners/${banner.image}-desktop.webp`} alt="" />
          </picture>
        </Link>
      )}
      {banner.cutouts?.map(c => (
        <Link key={c.image} className={`product-banner-cutout cutout-${c.image}`} href={`/products/${handles[c.productId]}`} tabIndex={-1} aria-hidden>
          <img src={`/banners/${c.image}.webp`} alt="" />
        </Link>
      ))}
      <div className="product-banner-text">
        <h2 className={banner.headlineInArt ? 'sr-only' : undefined}>{banner.headline}</h2>
        <p>{note ?? banner.line}</p>
        <Link className="product-banner-cta" href={href}>{banner.link.label} →</Link>
      </div>
    </section>
  )
}
