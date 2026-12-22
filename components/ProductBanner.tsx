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
.product-banner-links { display: flex; flex-wrap: wrap; gap: 0.6em 1.5em; pointer-events: auto; }
.product-banner-cta {
  font-weight: 600; font-size: max(14px, 1.2cqw); white-space: nowrap;
  border-bottom: 1.5px solid; padding-bottom: 0.12em; transition: opacity 0.2s;
}
.product-banner-cta:hover { opacity: 0.65; }

.pb-heart { background: #F9B7C4; color: #1A0A0D; }
.pb-heart .product-banner-text { left: 6cqw; top: 25.5cqw; width: 34cqw; }
.pb-heart p { margin-top: 0; }
.pb-mom { background: #BFE3EC; color: #2E3A33; }
.pb-mom .product-banner-text { left: 0; right: 0; top: 39.6cqw; align-items: center; text-align: center; }
.pb-mom p { margin: 0 0 1.1cqw; max-width: none; }
.pb-cat { background: #F2701D; color: #1E1512; }
.pb-cat .product-banner-text { left: 6cqw; top: 6cqw; width: 32cqw; }
.pb-bear { background: #BFE5CB; color: #3B2116; }
.pb-hedgehogs { background: #011714; color: #FFF1DC; }
.pb-bear .product-banner-text, .pb-hedgehogs .product-banner-text { left: 6cqw; top: 0; bottom: 0; width: 32cqw; justify-content: center; }
.pb-safari { background: #0E8F7E; color: #FFF6E4; }
.pb-safari .product-banner-text { left: 5cqw; top: 5cqw; width: 40cqw; }

/* Cutouts: the link sets the place, the picture inside it moves */
.product-banner-cutout { position: absolute; }
.product-banner-cutout img { display: block; width: 100%; height: auto; filter: drop-shadow(0 0.25cqw 0.5cqw rgba(40,20,0,0.22)); }

.pb-dogs { background: #FFCB3D; color: #33210C; }
.pb-dogs .product-banner-text { left: 0; right: 0; top: 3cqw; align-items: center; text-align: center; }
.pb-dogs p { margin: 1.3cqw 0 1cqw; max-width: none; }
.cutout-poodle { left: 24cqw; top: 18.6cqw; width: 27cqw; }
.cutout-shiba { left: -6cqw; top: 16.5cqw; width: 35cqw; }
.cutout-klee-kai { left: 79.5cqw; top: 18.5cqw; width: 26cqw; }
.cutout-golden { left: 60.5cqw; top: 14.2cqw; width: 28.5cqw; }
.cutout-frenchie { left: 43.5cqw; top: 19.5cqw; width: 26cqw; }
/* The dogs pop up one at a time, left to right */
.pb-dogs .product-banner-cutout img { animation: dogUp 0.8s cubic-bezier(0.2, 0.9, 0.3, 1) backwards; }
.pb-dogs .cutout-poodle img { animation-delay: 0.12s; }
.pb-dogs .cutout-frenchie img { animation-delay: 0.24s; }
.pb-dogs .cutout-golden img { animation-delay: 0.36s; }
.pb-dogs .cutout-klee-kai img { animation-delay: 0.48s; }
@keyframes dogUp { from { transform: translateY(35%); } }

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
  .pb-dogs .product-banner-text { left: 0; width: 100%; }
  .pb-dogs .cutout-poodle { left: -9cqw; top: 89cqw; width: 55cqw; z-index: 2; }
  .pb-dogs .cutout-shiba { left: -22cqw; top: 48cqw; width: 74cqw; }
  .pb-dogs .cutout-klee-kai { left: 62cqw; top: 93cqw; width: 50cqw; z-index: 2; }
  .pb-dogs .cutout-golden { left: 47cqw; top: 43cqw; width: 62cqw; }
  .pb-dogs .cutout-frenchie { left: 27cqw; top: 92cqw; width: 54cqw; z-index: 2; }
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
  const links = banner.links.map(l => ({ label: l.label, href: l.href ?? `/products/${handles[l.productId!]}` }))

  return (
    <section className={`product-banner pb-${banner.key}`}>
      <style>{CSS}</style>
      {banner.image && (
        // The words have the same link, so this one is only for clicking on the picture
        <Link className="product-banner-picture" href={links[0].href} tabIndex={-1} aria-hidden>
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
        <div className="product-banner-links">
          {links.map(l => <Link key={l.href} className="product-banner-cta" href={l.href}>{l.label} →</Link>)}
        </div>
      </div>
    </section>
  )
}
