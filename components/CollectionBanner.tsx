import Link from 'next/link'
import BannerPanels from '@/components/BannerPanels'
import type { CollectionBannerInfo } from '@/lib/collection-banners'

interface CollectionBannerProps {
  banner: CollectionBannerInfo
  // Product handles, in the same order as banner.prints.
  handles: string[]
}

// Sizes are in cqw (1% of the banner's width), so the words keep their place on the picture
// at every screen size. Phones get their own picture and layout.
const CSS = `
.collection-banner {
  position: relative; overflow: hidden; width: 100%; aspect-ratio: 2; container-type: inline-size;
  font-family: var(--font-instrument-sans), sans-serif;
}
.collection-banner a { color: inherit; text-decoration: none; }
.collection-banner picture, .collection-banner picture img { position: absolute; inset: 0; width: 100%; height: 100%; }
.collection-banner h2 {
  font-family: var(--font-instrument-serif), Georgia, serif;
  font-weight: 400; letter-spacing: -0.025em; line-height: 0.95; margin: 0; text-wrap: balance;
}
.collection-banner p { font-size: max(14px, 1.2cqw); line-height: 1.5; margin: 1.7cqw 0 2cqw; text-wrap: balance; }
.collection-banner-cta {
  display: inline-block; font-weight: 600; font-size: max(14px, 1.12cqw); white-space: nowrap;
  border-bottom: 1.5px solid; padding-bottom: 0.12em; transition: opacity 0.2s;
}
.collection-banner a:hover .collection-banner-cta, a.collection-banner-cta:hover { opacity: 0.65; }

/* Two halves, each a link with the print's name at the bottom */
.collection-banner-half {
  position: absolute; top: 0; bottom: 0; left: 0; width: 50%; padding-bottom: 3cqw;
  display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 1.2cqw;
}
.collection-banner-half + .collection-banner-half { left: 50%; }
.collection-banner-half h2 { font-size: 6.8cqw; }
.cb-sun-moon .collection-banner-half { color: #0A2F72; }
.cb-sun-moon .collection-banner-half + .collection-banner-half { color: #FFF7EA; }
.cb-cities .collection-banner-half { color: #2F3F4C; }
.cb-cities .collection-banner-half + .collection-banner-half { color: #FFF; }

/* Heading, one line and a link for each print */
.collection-banner-text { position: absolute; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; }
.collection-banner-links { display: flex; flex-direction: column; align-items: flex-start; gap: 0.85em; }
.cb-cats .collection-banner-text { left: 5.5cqw; bottom: 9%; width: 31cqw; color: #FFF4E0; }
.cb-cats h2 { font-size: 6.3cqw; }
.cb-california .collection-banner-text { left: 5cqw; width: 27cqw; color: #2B2413; }
.cb-california h2 { font-size: 6.1cqw; }
.cb-dim-sum .collection-banner-text { left: 30cqw; width: 40cqw; align-items: center; text-align: center; color: #2B1A12; pointer-events: none; }
.cb-dim-sum .collection-banner-links { flex-direction: row; gap: 1.8em; pointer-events: auto; }
.cb-dim-sum h2 { font-size: 5.8cqw; line-height: 0.92; max-width: 32cqw; }
.cb-dim-sum h2 em { display: block; color: #D9412B; font-size: 0.675em; line-height: 1.05; }
.cb-dim-sum p { max-width: 23cqw; margin: 1.8cqw 0 1.5cqw; }

/* The pictures themselves are clickable too */
.collection-banner-areas { position: absolute; inset: 0; display: flex; }
.collection-banner-areas a { flex: 1; }
.cb-cats .collection-banner-areas { left: 40.4cqw; right: 1cqw; }

/* California's paintings: one open, two narrow */
.cb-california { background: #FFD95E; }
.banner-panels { position: absolute; top: 0; bottom: 0; left: 35cqw; right: 0; display: flex; gap: 0.5cqw; --open: 41cqw; }
.banner-panel { position: relative; flex: 1 1 0; min-width: 0; overflow: hidden; transition: flex-grow 0.8s cubic-bezier(0.5, 0, 0.15, 1); }
.banner-panel.open { flex-grow: 3.4; }
/* Always as wide as an open panel, so the painting is uncovered without moving or stretching */
.banner-panel img { position: absolute; top: 0; left: 50%; width: var(--open); max-width: none; height: 100%; object-fit: cover; transform: translateX(-50%); }
.banner-panel::after { content: ''; position: absolute; inset: 72% 0 0; background: linear-gradient(transparent, rgba(16,24,10,0.7)); }
.banner-panel-label { position: absolute; z-index: 1; left: 1.3cqw; bottom: 1.5cqw; color: #FFF; white-space: nowrap; font-family: var(--font-instrument-serif), Georgia, serif; font-size: 2.15cqw; line-height: 1; }
.banner-panel-shop { opacity: 0; transition: opacity 0.4s ease; }
.banner-panel.open .banner-panel-shop { opacity: 1; }
.banner-panel-plus { display: none; }
/* Covers the painting: a button while it's narrow, a link once open. The link waits for the
   slide to finish, so a double tap doesn't leave the page. */
.banner-panel-hit { position: absolute; inset: 0; z-index: 2; padding: 0; border: none; background: transparent; cursor: pointer; }
a.banner-panel-hit { animation: bannerPanelLink 0.8s step-end; }
@keyframes bannerPanelLink { from { visibility: hidden; } to { visibility: visible; } }
@media (hover: hover) {
  .banner-panel:not(.open):hover { flex-grow: 1.2; }
}
@media (prefers-reduced-motion: reduce) {
  .banner-panel, .banner-panel-label, .banner-panel-plus { transition: none !important; }
}

/* Tablets: keep the words inside the circle */
@media (max-width: 1000px) {
  .cb-dim-sum h2 { font-size: 5.3cqw; }
  .cb-dim-sum p, .cb-dim-sum .collection-banner-cta { font-size: 13px; }
}
@media (max-width: 700px) {
  .collection-banner { aspect-ratio: 3 / 4.4; }
  .collection-banner p, .collection-banner-cta { font-size: 15px; }
  .collection-banner-half { width: 100%; height: 50%; bottom: auto; gap: 2cqw; padding-bottom: 4cqw; }
  .collection-banner-half + .collection-banner-half { left: 0; top: 50%; }
  .collection-banner-half h2 { font-size: 12.5cqw; }
  .cb-cats .collection-banner-text, .cb-california .collection-banner-text { left: 6cqw; right: 6cqw; top: 6cqw; bottom: auto; width: auto; }
  .cb-cats h2, .cb-california h2 { font-size: 12.4cqw; }
  .cb-cats p, .cb-california p { margin: 3cqw 0 3.4cqw; }
  .collection-banner-links { flex-direction: row; gap: 1.3em; }
  .cb-dim-sum .collection-banner-text { left: 13cqw; width: 74cqw; }
  .cb-dim-sum h2 { font-size: 9.6cqw; max-width: 54cqw; }
  .cb-dim-sum p { max-width: 52cqw; font-size: 13px; margin: 2.4cqw 0 2.2cqw; }
  .cb-dim-sum .collection-banner-links { gap: 1.1em; }
  .cb-dim-sum .collection-banner-cta { font-size: 13px; }
  .cb-dim-sum .collection-banner-areas { flex-direction: column; }
  .cb-cats .collection-banner-areas { left: 3cqw; right: 3cqw; top: 42%; }
  .banner-panels { left: 0; top: 43%; gap: 1cqw; --open: 64cqw; }
  /* Narrow panels have no room for a name here, so they get a small plus */
  .banner-panel-label { left: 3cqw; bottom: 3.4cqw; font-size: 5.6cqw; opacity: 0; transition: opacity 0.4s ease; }
  .banner-panel.open .banner-panel-label { opacity: 1; }
  .banner-panel-plus {
    display: block; position: absolute; z-index: 1; left: 50%; bottom: 3cqw; width: 28px; height: 28px; margin-left: -14px;
    border-radius: 50%; transition: opacity 0.4s ease;
    background: linear-gradient(#2B2413, #2B2413) center / 11px 1.5px no-repeat, linear-gradient(#2B2413, #2B2413) center / 1.5px 11px no-repeat, #FFF7EA;
  }
  .banner-panel.open .banner-panel-plus { opacity: 0; }
}
/* The smallest phones: the pictures shrink but the text can't, so tighten it */
@media (max-width: 350px) {
  .collection-banner p, .collection-banner-cta { font-size: 13px; }
  .collection-banner-links { gap: 0.9em; }
  .cb-dim-sum p, .cb-dim-sum .collection-banner-cta { font-size: 11px; }
}
`

export default function CollectionBanner({ banner, handles }: CollectionBannerProps) {
  const [before, after] = banner.key === 'dim-sum' ? banner.headline!.split(' and ') : [banner.headline]

  return (
    <section className={`collection-banner cb-${banner.key}`}>
      <style>{CSS}</style>
      {banner.image ? (
        <picture>
          <source media="(max-width: 700px)" srcSet={`/collections/${banner.image}-phone.webp`} />
          <img src={`/collections/${banner.image}-desktop.webp`} alt="" />
        </picture>
      ) : (
        <BannerPanels panels={banner.prints.map((p, i) => ({ label: p.label, handle: handles[i], image: p.panel! }))} />
      )}

      {banner.headline ? (
        <>
          {banner.image && (
            <div className="collection-banner-areas" aria-hidden>
              {handles.map(h => <Link key={h} href={`/products/${h}`} tabIndex={-1} />)}
            </div>
          )}
          <div className="collection-banner-text">
            <h2>{before}{after && <><em> and </em>{after}</>}</h2>
            <p>Original art, printed in the San Francisco Bay Area.</p>
            <div className="collection-banner-links">
              {banner.prints.map((p, i) => (
                <Link key={p.productId} className="collection-banner-cta" href={`/products/${handles[i]}`}>{p.label} →</Link>
              ))}
            </div>
          </div>
        </>
      ) : banner.prints.map((p, i) => (
        <Link key={p.productId} className="collection-banner-half" href={`/products/${handles[i]}`}>
          <h2>{p.label}</h2>
          <span className="collection-banner-cta">Shop the print →</span>
        </Link>
      ))}
    </section>
  )
}
