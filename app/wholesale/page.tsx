/* eslint-disable @next/next/no-img-element -- small pictures that are already sized */
import Link from 'next/link'
import Nav from '@/components/Nav'
import { getWholesaleCatalog } from '@/lib/wholesale-catalog'
import { SECTION_COLORS, TERMS } from '@/lib/wholesale-terms'
import { ArrowOutIcon } from '@/components/Icons'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Wholesale | Rocket Boogie Co.',
  description: 'Carry Rocket Boogie Co. in your shop. Order wholesale directly from us or through Faire.',
}

const CATALOG = '/wholesale/catalog.pdf'
const EMAIL = 'hello@rocketboogie.com'
const FAIRE = 'https://rocketboogieco.faire.com?utm_source=embed'

// Cutouts from the deal banners, by shop section
const ART: Record<string, string[]> = {
  stickers: ['cali-bear', 'moon-rabbit'],
  'sticker-packs': ['croissant', 'eclair', 'canele'],
  prints: ['kyoto', 'planets'],
  'mini-prints': ['happy-sun', 'white-rabbit'],
  cards: ['heart-card', 'dinomite-card'],
}

const STEPS = [
  { title: 'Look through the catalog', text: 'It has a photo, size, SKU and wholesale price for everything we offer.' },
  { title: 'Email us your list', text: 'Send the SKUs and how many you want of each, along with your shipping address.' },
  { title: 'Pay the invoice', text: 'We’ll send a Stripe invoice, then pack and ship your order once it’s paid.' },
]

const CSS = `
.ws-wrap { max-width: 1400px; margin: 0 auto; padding: 0 1.5rem; }
.ws h1, .ws h2 { font-weight: 400; letter-spacing: -0.03em; line-height: 1; margin: 0; text-wrap: balance; }
.ws h2 { font-size: clamp(2rem, 3.6vw, 3.25rem); }
.ws-section { padding: clamp(3.5rem, 6vw, 5.5rem) 0; }

.ws-hero { background: #8FD6EE; color: #17324A; overflow: hidden; }
.ws-hero-inner { display: grid; grid-template-columns: 1.05fr 1fr; align-items: center; gap: 2rem; min-height: 540px; }
.ws-hero-text { padding: 3.5rem 0; }
.ws-hero h1 { font-size: clamp(2.9rem, 5.6vw, 5.5rem); }
.ws-hero p { font-size: clamp(1rem, 1.3vw, 1.2rem); line-height: 1.5; margin: 1.4rem 0 2rem; max-width: 31em; text-wrap: pretty; }
.ws-buttons { display: flex; flex-wrap: wrap; gap: 0.75rem; }
.ws-button { padding: 0.85rem 1.5rem; border-radius: 0.625rem; border: 1.5px solid currentColor; color: inherit; font-weight: 600; font-size: 0.95rem; text-decoration: none; transition: opacity 0.15s; }
.ws-button:hover { opacity: 0.8; }
.ws-button-main { background: var(--accent); border-color: var(--accent-border); color: var(--foreground); }

/* The catalog, drawn as a cover with a page peeking out behind it */
.ws-book { position: relative; display: block; justify-self: center; width: min(330px, 62vw); aspect-ratio: 8.5 / 11; color: var(--foreground); text-decoration: none; }
.ws-sheet { position: absolute; inset: 0; background: var(--background); border-radius: 0.6rem; box-shadow: 0 14px 34px rgba(23, 50, 74, 0.24); overflow: hidden; transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1); }
.ws-inside { transform: translate(24%, 3%) rotate(9deg); padding: 7%; }
.ws-cover { transform: translateX(-13%) rotate(-5deg); padding: 9% 9% 0; display: flex; flex-direction: column; }
.ws-book:hover .ws-inside { transform: translate(29%, 3%) rotate(12deg); }
.ws-book:hover .ws-cover { transform: translateX(-15%) rotate(-7deg); }
.ws-cover-logo { width: 38%; margin-left: -2%; }
.ws-cover-title { font-family: var(--font-serif), Georgia, serif; font-size: clamp(2.2rem, 4.2vw, 3.3rem); line-height: 0.95; letter-spacing: -0.03em; margin-top: 7%; }
.ws-cover-art { position: relative; flex: 1; margin: 9% -11% 0; background: #FFD648; }
.ws-cover-art img { position: absolute; }
.ws-band { height: 8.5%; border-radius: 0.35rem; margin-bottom: 4%; }
.ws-line { display: flex; align-items: center; gap: 7%; padding-bottom: 3.5%; margin-bottom: 3.5%; border-bottom: 1px solid var(--border); }
.ws-line img { width: 19%; aspect-ratio: 1; object-fit: contain; }
.ws-line i { display: block; height: 5px; border-radius: 3px; background: #ddd8d0; }

.ws-types { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-top: 2rem; }
.ws-type { border-radius: 1rem; padding: 1.3rem 1.3rem 0; height: 270px; display: flex; flex-direction: column; overflow: hidden; text-decoration: none; transition: transform 0.25s; }
.ws-type:hover { transform: translateY(-4px); }
.ws-type h3 { font-size: 1.7rem; font-weight: 400; font-style: italic; letter-spacing: -0.02em; line-height: 1; margin: 0 0 0.45rem; }
.ws-type p { font-size: 0.85rem; margin: 0; }
.ws-type div { flex: 1; min-height: 0; display: flex; justify-content: center; align-items: center; gap: 4%; padding: 0.75rem 0 1.1rem; }
.ws-type img { min-width: 0; max-width: 47%; max-height: 100%; object-fit: contain; filter: drop-shadow(0 2px 4px rgba(40, 20, 0, 0.22)); transform: rotate(-5deg); }
.ws-type img:nth-child(even) { transform: rotate(5deg); }
.ws-type img:nth-last-child(3), .ws-type img:nth-last-child(3) ~ img { max-width: 30%; }

.ws-how { background: #FFF; border-block: 1px solid var(--border); }
.ws-steps { list-style: none; margin: 2.5rem 0 3rem; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 2.5rem; }
.ws-steps b { display: grid; place-items: center; width: 2.6rem; height: 2.6rem; border-radius: 50%; font-family: var(--font-serif), Georgia, serif; font-weight: 400; font-size: 1.45rem; margin-bottom: 1rem; }
.ws-steps h3 { font-family: inherit; font-size: 1.1rem; font-weight: 600; margin: 0 0 0.4rem; }
.ws-steps p { margin: 0; line-height: 1.55; opacity: 0.7; max-width: 24em; }
.ws-terms { margin: 0; display: grid; grid-template-columns: 1fr 1.35fr 1.1fr 1.1fr; background: var(--background); border: 1px solid var(--border); border-radius: 1rem; }
.ws-terms > div { padding: 1.4rem 1.5rem; border-left: 1px solid var(--border); }
.ws-terms > div:first-child { border-left: none; }
.ws-terms dt { font-size: 0.72rem; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--accent-border); margin-bottom: 0.5rem; }
.ws-terms dd { margin: 0; font-size: 0.92rem; line-height: 1.6; }
.ws-terms dd em { white-space: nowrap; }
.ws-email { margin: 2rem 0 0; font-size: 1.05rem; }
.ws-email a { color: inherit; font-weight: 600; }

.ws-faire-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 1.5rem; flex-wrap: wrap; margin-bottom: 2rem; }
.ws-faire-head p { margin: 0.8rem 0 0; opacity: 0.7; line-height: 1.5; }
.ws-faire { background: var(--muted); border-radius: 1rem; overflow: hidden; }
.ws-faire iframe { display: block; border: none; width: 900px; max-width: 100%; height: 600px; margin: 0 auto; }

@media (max-width: 800px) {
  .ws-hero-inner { grid-template-columns: 1fr; gap: 0; }
  .ws-hero-text { padding: 3rem 0 2.5rem; }
  .ws-book { width: 230px; margin-bottom: 3rem; }
  .ws-types { grid-template-columns: 1fr 1fr; gap: 0.75rem; }
  .ws-type { height: 215px; padding: 1rem 1rem 0; }
  .ws-type h3 { font-size: 1.4rem; }
  .ws-type:last-child:nth-child(odd) { grid-column: 1 / -1; }
  .ws-steps { grid-template-columns: 1fr; gap: 1.75rem; }
  .ws-steps li { display: grid; grid-template-columns: 2.6rem 1fr; column-gap: 1rem; }
  .ws-steps b { grid-row: span 2; }
  .ws-terms { grid-template-columns: 1fr 1fr; }
  .ws-terms > div { padding: 1.1rem; }
  .ws-terms > div:nth-child(odd) { border-left: none; }
  .ws-terms > div:nth-child(n + 3) { border-top: 1px solid var(--border); }
}
@media (max-width: 520px) {
  .ws-terms { grid-template-columns: 1fr; }
  .ws-terms > div { border-left: none; }
  .ws-terms > div + div { border-top: 1px solid var(--border); }
}
@media (prefers-reduced-motion: reduce) { .ws-sheet, .ws-type { transition: none; } }
`

const deal = (name: string) => `/deals/${name}.webp`

function Booklet() {
  return (
    <a href={CATALOG} target="_blank" className="ws-book" aria-label="Open the wholesale catalog PDF">
      <span className="ws-sheet ws-inside">
        {[['stickers', 'egg-tart', 'dancing-poppy', 'cali-bear'], ['prints', 'trees', 'kyoto']].map(([section, ...images]) => (
          <span key={section} style={{ display: 'contents' }}>
            <span className="ws-band" style={{ display: 'block', background: SECTION_COLORS[section].background }} />
            {images.map(image => (
              <span key={image} className="ws-line">
                <img src={deal(image)} alt="" />
                <span style={{ flex: 1 }}><i style={{ width: '70%', marginBottom: 6 }} /><i style={{ width: '45%' }} /></span>
                <i style={{ width: '16%' }} />
              </span>
            ))}
          </span>
        ))}
      </span>
      <span className="ws-sheet ws-cover">
        <img src="/logo.png" alt="" className="ws-cover-logo" />
        <span className="ws-cover-title">Wholesale Catalog</span>
        <span className="ws-cover-art">
          <img src={deal('cali-bear')} alt="" style={{ width: '62%', left: '19%', top: '-9%' }} />
          <img src={deal('moon-rabbit')} alt="" style={{ width: '31%', left: '8%', bottom: '6%', transform: 'rotate(-8deg)' }} />
          <img src={deal('dancing-poppy')} alt="" style={{ width: '34%', right: '8%', bottom: '5%', transform: 'rotate(7deg)' }} />
        </span>
      </span>
    </a>
  )
}

export default async function WholesalePage() {
  const sections = await getWholesaleCatalog()
  const hasCatalog = sections.length > 0

  return (
    <>
      <Nav />
      <main className="ws">
        <style>{CSS}</style>

        <section className="ws-hero">
          <div className="ws-wrap ws-hero-inner">
            <div className="ws-hero-text">
              <h1>Carry our art in your shop</h1>
              <p>
                We design, print and pack our stickers, prints and greeting cards in our own studio.
                You can order wholesale directly from us, or through Faire.
              </p>
              <div className="ws-buttons">
                {hasCatalog && <a href={CATALOG} target="_blank" className="ws-button ws-button-main">Open the catalog</a>}
                <a href={FAIRE} target="_blank" rel="noopener noreferrer" className="ws-button">Order on Faire <ArrowOutIcon /></a>
              </div>
            </div>
            {hasCatalog && <Booklet />}
          </div>
        </section>

        {hasCatalog && (
          <>
            <section className="ws-section">
              <div className="ws-wrap">
                <h2>What you can carry</h2>
                <div className="ws-types">
                  {sections.filter(section => ART[section.slug]).map(({ slug, label, products }) => {
                    const lowest = Math.min(...products.flatMap(p => p.options.map(o => o.wholesale)))
                    return (
                      <Link key={slug} href={`/shop?type=${slug}`} className="ws-type" style={SECTION_COLORS[slug]}>
                        <h3>{label}</h3>
                        <p>{products.length} {products.length === 1 ? 'design' : 'designs'}, from ${lowest.toFixed(2)}</p>
                        <div>{ART[slug].map(image => <img key={image} src={deal(image)} alt="" />)}</div>
                      </Link>
                    )
                  })}
                </div>
              </div>
            </section>

            <section className="ws-section ws-how">
              <div className="ws-wrap">
                <h2>Ordering directly from us</h2>
                <ol className="ws-steps">
                  {STEPS.map(({ title, text }, i) => (
                    <li key={title}>
                      <b style={SECTION_COLORS[['stickers', 'mini-prints', 'prints'][i]]}>{i + 1}</b>
                      <h3>{title}</h3>
                      <p>{text}</p>
                    </li>
                  ))}
                </ol>
                <dl className="ws-terms">
                  {TERMS.map(({ label, lines }) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      {lines.map(({ bold, text }) => <dd key={bold ?? text}>{bold ? <><strong>{bold}</strong> <em>{text}</em></> : text}</dd>)}
                    </div>
                  ))}
                </dl>
                <p className="ws-email">Send orders and questions to <a href={`mailto:${EMAIL}?subject=Wholesale%20order`}>{EMAIL}</a>.</p>
              </div>
            </section>
          </>
        )}

        <section className="ws-section">
          <div className="ws-wrap">
            <div className="ws-faire-head">
              <div>
                <h2>Prefer to use Faire?</h2>
                <p>Our shop is there too, and you can place your order through your Faire account.</p>
              </div>
              <a href={FAIRE} target="_blank" rel="noopener noreferrer" className="ws-button">Open in Faire <ArrowOutIcon /></a>
            </div>
            <div className="ws-faire">
              <iframe src="https://www.faire.com/embed/bw_5pkgku37ku" scrolling="no" loading="lazy" title="Rocket Boogie Co. on Faire" />
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
