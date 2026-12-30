import Image from 'next/image'
import Link from 'next/link'
import Nav from '@/components/Nav'
import { SECTION_COLORS } from '@/lib/wholesale-terms'

export const metadata = {
  title: 'About Us | Rocket Boogie Co.',
  description: 'Scott and Tammy create original watercolor and gouache art in San Francisco.',
}

const LINKS = [
  { title: 'Shop our art', href: '/shop', text: 'Browse our prints, greeting cards, stickers and more.' },
  { title: 'Meet us at a market', href: '/events', text: 'We’re at Bay Area markets through the year, and at holiday shows in November and December.' },
  { title: 'Carry us in your shop', href: '/wholesale', text: 'You can order wholesale directly from us or through Faire.' },
  { title: 'Invite us to your office', href: '/contact', text: 'We set up pop-ups for companies, so send us a note about yours.' },
]

const CSS = `
.ab-wrap { max-width: 1400px; margin: 0 auto; padding: 0 1.5rem; }
/* Every section uses the same three columns, so their edges line up down the page */
.ab-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: clamp(2rem, 4vw, 3.5rem); }
.ab-wide { grid-column: span 2; }
.ab h1, .ab h2, .ab h3 { font-weight: 400; letter-spacing: -0.03em; line-height: 1; margin: 0; text-wrap: balance; }
.ab p { margin: 0; text-wrap: pretty; }

.ab-intro .ab-wrap { padding-top: clamp(2rem, 3.5vw, 3rem); padding-bottom: clamp(2.25rem, 4vw, 3.5rem); }
.ab-top { align-items: center; }
.ab-photo { position: relative; aspect-ratio: 6 / 5; border-radius: 1rem; overflow: hidden; }
.ab-photo img { object-fit: cover; object-position: 75% 50%; }
.ab h1 { font-size: clamp(2.75rem, 6vw, 6rem); }
.ab-story p { font-size: clamp(1.05rem, 1.35vw, 1.2rem); line-height: 1.55; margin-top: 1.1rem; max-width: 40em; }

.ab-facts { row-gap: 1.75rem; margin-top: clamp(1.75rem, 3vw, 2.5rem); }
.ab-facts h2 { font-size: 2rem; }
.ab-facts p { margin-top: 0.6rem; line-height: 1.55; }

.ab-make .ab-wrap { padding-top: clamp(3rem, 6vw, 5rem); padding-bottom: clamp(3rem, 6vw, 5rem); }
.ab-make h2 { font-size: 1.5rem; letter-spacing: -0.015em; }
.ab-make p { font-family: var(--font-serif), Georgia, serif; font-size: clamp(1.8rem, 3.7vw, 3.25rem); line-height: 1.17; letter-spacing: -0.025em; margin-top: 1rem; }

.ab-find { row-gap: 2rem; padding-top: clamp(3rem, 6vw, 5rem); padding-bottom: clamp(3.5rem, 6vw, 5.5rem); }
.ab-find h2 { font-size: clamp(2.1rem, 3.6vw, 3.25rem); }
.ab-links { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 2.25rem clamp(2rem, 4vw, 3.5rem); }
.ab-links h3 { font-size: 1.75rem; letter-spacing: -0.02em; line-height: 1.15; }
.ab-links a { color: inherit; text-decoration-line: underline; text-decoration-color: var(--accent); text-decoration-thickness: 2px; text-underline-offset: 0.18em; }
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
            <div className="ab-grid ab-facts">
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
          </div>
        </section>

        <section className="ab-make" style={SECTION_COLORS.stickers}>
          <div className="ab-wrap">
            <h2>How we make things</h2>
            <p>
              Every design begins as an original painting in gouache or watercolor. We print the art in our
              San Francisco Bay Area studio, where we also cut and laminate the stickers, and score and pack the cards ourselves.
            </p>
          </div>
        </section>

        <section className="ab-wrap ab-grid ab-find">
          <h2>Where to find us</h2>
          <ul className="ab-wide ab-links">
            {LINKS.map(({ title, href, text }) => (
              <li key={href}>
                <h3><Link href={href}>{title}</Link></h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  )
}
