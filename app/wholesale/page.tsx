import Nav from '@/components/Nav'
import { getWholesaleCatalog } from '@/lib/wholesale-catalog'

export const revalidate = 86400 // the same as the catalog PDF

export const metadata = {
  title: 'Wholesale | Rocket Boogie Co.',
  description: 'Carry Rocket Boogie Co. in your shop. Order wholesale directly from us or through Faire.',
}

const CATALOG = '/wholesale/catalog.pdf'

// Styled like the deal strips on the shop page (components/DealBanner.tsx)
const CSS = `
.catalog-strip { display: flex; align-items: center; justify-content: space-between; gap: 1.5rem; flex-wrap: wrap; background: #8FD6EE; color: #17324A; border-radius: 1rem; padding: 1.75rem 2rem; margin-bottom: 1.5rem; }
.catalog-strip h2 { font-weight: 400; font-size: clamp(1.5rem, 2.7vw, 2.4rem); line-height: 1; letter-spacing: -0.025em; margin: 0 0 0.5rem; }
.catalog-strip p { font-size: 0.875rem; line-height: 1.4; margin: 0; }
.catalog-button { flex: none; padding: 0.7rem 1.4rem; border-radius: 0.625rem; background: var(--accent); border: 1.5px solid var(--accent-border); color: var(--foreground); font-size: 0.9rem; font-weight: 600; text-decoration: none; transition: opacity 0.15s; }
.catalog-viewer { display: block; width: 100%; height: 820px; border: 1px solid var(--border); border-radius: 1rem; margin-bottom: 2.5rem; }
/* Phones don't show PDFs inside a page, so they only get the button */
@media (max-width: 820px) { .catalog-viewer { display: none; } }
`

export default async function WholesalePage() {
  const hasCatalog = (await getWholesaleCatalog()).length > 0

  return (
    <>
      <Nav />
      <main style={{ maxWidth: 1400, margin: '0 auto', padding: '2.5rem 1.5rem 5rem' }}>

        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <h1
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: 'clamp(2rem, 4vw, 3rem)',
              fontWeight: 400,
              letterSpacing: '-0.02em',
              margin: '0 0 0.75rem',
            }}
          >
            Wholesale
          </h1>
          <p style={{ opacity: 0.55, fontSize: '0.95rem', lineHeight: 1.6, margin: '0 0 0.5rem', maxWidth: 560 }}>
            Interested in carrying Rocket Boogie Co. in your shop? You can order directly from us
            using the catalog, or through our Faire shop.
          </p>
          <a
            href="https://rocketboogieco.faire.com?utm_source=embed"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: '0.8rem',
              opacity: 0.45,
              color: 'var(--foreground)',
              transition: 'opacity 0.15s',
            }}
            className="hover:opacity-100"
          >
            Open in Faire ↗
          </a>
        </div>

        {hasCatalog && (
          <section>
            <style>{CSS}</style>
            <div className="catalog-strip">
              <div>
                <h2>Order directly from us</h2>
                <p>Email <a href="mailto:hello@rocketboogie.com" style={{ color: 'inherit' }}>hello@rocketboogie.com</a> with the items you&rsquo;d like.</p>
              </div>
              <a href={CATALOG} target="_blank" className="catalog-button hover:opacity-80">Open the PDF</a>
            </div>
            <iframe src={`${CATALOG}#view=FitH`} title="Rocket Boogie Co. wholesale catalog" className="catalog-viewer" loading="lazy" />
          </section>
        )}

        {/* Faire embed */}
        <div
          style={{
            background: 'var(--muted)',
            borderRadius: '1rem',
            overflow: 'hidden',
            width: '100%',
          }}
        >
          <iframe
            src="https://www.faire.com/embed/bw_5pkgku37ku"
            width="900"
            height="600"
            scrolling="no"
            style={{
              margin: '0 auto',
              border: 'none',
              display: 'block',
              maxWidth: '100%',
              width: '900px',
              height: '600px',
            }}
            title="Rocket Boogie Co. on Faire"
          />
        </div>

      </main>
    </>
  )
}
