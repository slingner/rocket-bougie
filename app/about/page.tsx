import type { CSSProperties } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import Nav from '@/components/Nav'
import { SECTION_COLORS } from '@/lib/wholesale-terms'

export const metadata = {
  title: 'About Us | Rocket Boogie Co.',
  description: 'Scott and Tammy create original watercolor and gouache art in San Francisco.',
}

// The section above hangs over this one in scallops, like the edge of our booth banner
const band = (section: string, above: string) =>
  ({ ...SECTION_COLORS[section], '--above': SECTION_COLORS[above].background }) as CSSProperties

const LINKS = [
  { title: 'Shop our art', href: '/shop', color: SECTION_COLORS.stickers.background, text: 'Browse our prints, greeting cards, stickers and more.' },
  { title: 'Meet us at a market', href: '/events', color: SECTION_COLORS.prints.background, text: 'We’re at Bay Area markets through the year, and at holiday shows in November and December.' },
  { title: 'Carry us in your shop', href: '/wholesale', color: SECTION_COLORS['mini-prints'].background, text: 'You can order wholesale directly from us or through Faire.' },
  { title: 'Invite us to your office', href: '/contact', color: SECTION_COLORS['sticker-packs'].background, text: 'We set up pop-ups for companies, so send us a note about yours.' },
]

const CSS = `
.ab-wrap { max-width: 1400px; margin: 0 auto; padding: 0 1.5rem; }
/* Every section uses the same three columns, so their edges line up down the page */
.ab-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: clamp(2rem, 4vw, 3.5rem); }
.ab-wide { grid-column: span 2; }
.ab h1, .ab h2, .ab h3 { font-weight: 400; letter-spacing: -0.03em; line-height: 1; margin: 0; text-wrap: balance; }
.ab p { margin: 0; text-wrap: pretty; }

.ab-band { position: relative; }
.ab-band::before { content: ''; position: absolute; top: -1px; left: 0; right: 0; height: 20px; background: radial-gradient(circle at 50% 0, var(--above) 19.5px, transparent 20px) 0 0 / 40px 20px round; }

.ab-intro .ab-wrap { padding-top: clamp(2rem, 3vw, 2.75rem); padding-bottom: clamp(1.75rem, 2.5vw, 2.25rem); }
.ab-top { align-items: center; }
.ab-photo { position: relative; aspect-ratio: 6 / 5; border-radius: 1rem; overflow: hidden; }
.ab-photo img { object-fit: cover; object-position: 75% 50%; }
.ab h1 { font-size: clamp(2.75rem, 7.4vw, 7.4rem); }
.ab-story p { font-size: clamp(1.05rem, 1.35vw, 1.2rem); line-height: 1.55; margin-top: 1.1rem; max-width: 40em; }

.ab-facts { row-gap: 1.75rem; padding-top: clamp(3rem, 4vw, 3.75rem); padding-bottom: clamp(2rem, 3.5vw, 3.25rem); }
.ab-facts h2 { font-size: clamp(2.4rem, 3.4vw, 3.25rem); }
.ab-facts p { margin-top: 0.6rem; line-height: 1.55; }

.ab-make .ab-wrap { padding-top: clamp(4.5rem, 7vw, 6.5rem); padding-bottom: clamp(3.5rem, 6vw, 5.5rem); }
.ab-make h2 { font-size: clamp(1.5rem, 2.2vw, 2rem); letter-spacing: -0.015em; }
.ab-make p { font-family: var(--font-serif), Georgia, serif; font-size: clamp(2.2rem, 5vw, 4.75rem); line-height: 1.08; letter-spacing: -0.03em; margin-top: 1.25rem; }
.ab-make em { font-style: normal; color: #FFD648; }

.ab-find { row-gap: 2rem; padding-top: clamp(4.5rem, 7vw, 6.5rem); padding-bottom: clamp(3.5rem, 6vw, 5.5rem); }
.ab-find h2 { font-size: clamp(2.4rem, 4.6vw, 4.25rem); }
.ab-links { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 2.25rem clamp(2rem, 4vw, 3.5rem); }
.ab-links h3 { font-size: clamp(1.9rem, 2.4vw, 2.25rem); letter-spacing: -0.02em; line-height: 1.15; }
.ab-links a { color: inherit; text-decoration-line: underline; text-decoration-color: var(--line); text-decoration-thickness: 5px; text-decoration-skip-ink: none; text-underline-offset: 0.18em; }
.ab-links a:hover { text-decoration-color: currentColor; }
.ab-links p { margin-top: 0.6rem; line-height: 1.55; color: #55524d; }

@media (max-width: 800px) {
  .ab-grid { grid-template-columns: minmax(0, 1fr); }
  .ab-wide { grid-column: auto; }
  .ab-top { row-gap: 1.5rem; }
  .ab-story { order: -1; }
  .ab-photo { aspect-ratio: 3 / 2; }
}
@media (max-width: 560px) {
  .ab-links { grid-template-columns: 1fr; gap: 1.75rem; }
}
`

export default function AboutPage() {
  const years = new Date().getFullYear() - 2015

  return (
    <>
      <Nav />
      <main className="ab">
        <style>{CSS}</style>

        <section className="ab-intro" style={SECTION_COLORS.prints}>
          <div className="ab-wrap">
            <div className="ab-grid ab-top">
              <div className="ab-photo">
                <Image
                  src="/about-booth.jpg"
                  alt="Scott and Tammy laughing with two customers at their booth at Accenture’s Lunar New Year Pop-Up Market"
                  fill
                  priority
                  sizes="(max-width: 800px) 100vw, 640px"
                />
              </div>
              <div className="ab-wide ab-story">
                <h1>We’re Scott and Tammy</h1>
                <p>
                  We’re the husband-and-wife team behind Rocket Boogie Co., a small art and stationery studio.
                  We’ve spent {years} years making art together, and our paintings become prints, greeting cards
                  and everyday objects that we hope bring a little more joy to the people who receive them.
                </p>
                <p>We’re a women-owned and AAPI-owned small business.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="ab-band" style={band('stickers', 'prints')}>
          <div className="ab-wrap ab-grid ab-facts">
            <div>
              <h2>Scott</h2>
              <p>Scott brings the quirky, fun-loving energy, and dreams up the playful characters that give Rocket Boogie its personality.</p>
            </div>
            <div>
              <h2>Tammy</h2>
              <p>Tammy is the heart of the designs. She adds the beauty, warmth and technical artistry that make each illustration worth keeping.</p>
            </div>
            <div>
              <h2>Our name</h2>
              <p>We wanted a name that was as fun as our art, and Rocket Boogie made us smile.</p>
            </div>
          </div>
        </section>

        <section className="ab-band ab-make" style={band('cards', 'stickers')}>
          <div className="ab-wrap">
            <h2>How we make things</h2>
            <p>
              Every design begins as an <em>original painting</em> in gouache or watercolor. We <em>print the art</em> in
              our San Francisco Bay Area studio, where we also <em>cut and laminate</em> the stickers,
              and <em>score and pack</em> the cards ourselves.
            </p>
          </div>
        </section>

        <section className="ab-band" style={{ '--above': SECTION_COLORS.cards.background } as CSSProperties}>
          <div className="ab-wrap ab-grid ab-find">
            <h2>Where to find us</h2>
            <ul className="ab-wide ab-links">
              {LINKS.map(({ title, href, color, text }) => (
                <li key={href}>
                  <h3><Link href={href} style={{ '--line': color } as CSSProperties}>{title}</Link></h3>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
    </>
  )
}
