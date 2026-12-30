import type { ReactNode } from 'react'
import Nav from './Nav'

// The simple layout shared by the FAQ and Events pages: a colored header, then sections
// that each have a small colored label on the left

type Colors = { background: string; color: string }

const CSS = `
.info-wrap { max-width: 1080px; margin: 0 auto; padding: 0 1.5rem; }
.info h1, .info h2 { font-weight: 400; line-height: 1; margin: 0; text-wrap: balance; }
.info a { color: inherit; font-weight: 600; }

.info-hero .info-wrap { padding-top: clamp(2.5rem, 5vw, 4rem); padding-bottom: clamp(2.5rem, 5vw, 4rem); }
.info h1 { font-size: clamp(2.5rem, 5vw, 4rem); letter-spacing: -0.03em; }
.info-hero p { font-size: 1.05rem; line-height: 1.5; margin: 1rem 0 0; }

.info-section { display: grid; grid-template-columns: 260px 1fr; gap: 3rem; padding: clamp(2.5rem, 5vw, 3.75rem) 0; border-bottom: 1px solid var(--border); }
.info-section h2 { justify-self: start; align-self: start; padding: 0.5rem 0.9rem 0.6rem; border-radius: 0.625rem; font-size: 1.5rem; letter-spacing: -0.015em; }
.info-list { margin: 0; display: grid; gap: 2rem; }
.info-list dt { font-family: var(--font-serif), Georgia, serif; font-size: 1.5rem; line-height: 1.2; letter-spacing: -0.015em; }
.info-list dd { margin: 0.4rem 0 0; line-height: 1.6; max-width: 38em; color: #55524d; text-wrap: pretty; }
.info-list a { color: var(--foreground); }

.info-end { padding: clamp(2.5rem, 5vw, 3.75rem) 0 clamp(3.5rem, 6vw, 5rem); line-height: 1.6; margin: 0; }

@media (max-width: 800px) {
  .info-section { grid-template-columns: 1fr; gap: 1.5rem; }
}
`

export function InfoSection({ heading, colors, children }: { heading: string; colors: Colors; children: ReactNode }) {
  return (
    <section className="info-section">
      <h2 style={colors}>{heading}</h2>
      {children}
    </section>
  )
}

type Props = { title: string; intro: string; colors: Colors; end: ReactNode; children: ReactNode }

export default function InfoPage({ title, intro, colors, end, children }: Props) {
  return (
    <>
      <Nav />
      <main className="info">
        <style>{CSS}</style>
        <section className="info-hero" style={colors}>
          <div className="info-wrap">
            <h1>{title}</h1>
            <p>{intro}</p>
          </div>
        </section>
        <div className="info-wrap">
          {children}
          <p className="info-end">{end}</p>
        </div>
      </main>
    </>
  )
}
