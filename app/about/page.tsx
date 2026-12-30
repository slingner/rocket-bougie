import Image from 'next/image'
import Link from 'next/link'
import Nav from '@/components/Nav'
import { SECTION_COLORS } from '@/lib/wholesale-terms'

export const metadata = {
  title: 'About Us | Rocket Boogie Co.',
  description: 'Scott and Tammy create original watercolor and gouache art in San Francisco.',
}

const STEPS = [
  { title: 'We paint it', color: '#F9B7C4', text: 'Every design begins as an original painting in gouache or watercolor.' },
  { title: 'We print it', color: '#FFD648', text: 'We print the art ourselves in our studio in the San Francisco Bay Area.' },
  { title: 'We finish it', color: '#8FD6EE', text: 'We cut and laminate the stickers, and score and pack the cards.' },
]

const LINKS = [
  { title: 'Shop our art', href: '/shop', text: 'Browse our prints, greeting cards, stickers and more.' },
  { title: 'Meet us at a market', href: '/events', text: 'We’re at Bay Area markets through the year, and at holiday shows in November and December.' },
  { title: 'Carry us in your shop', href: '/wholesale', text: 'You can order wholesale directly from us or through Faire.' },
  { title: 'Invite us to your office', href: '/contact', text: 'We set up pop-ups for companies, so send us a note about yours.' },
]

const CSS = `
.ab { --navy: #17324A; --soft: #55524d; }
.ab-wrap { max-width: 1240px; margin: 0 auto; padding: 0 1.5rem; }
.ab h1, .ab h2, .ab h3 { font-weight: 400; letter-spacing: -0.03em; line-height: 1; margin: 0; text-wrap: balance; }
.ab h2 { font-size: clamp(2.1rem, 3.6vw, 3.25rem); }
.ab p { margin: 0; text-wrap: pretty; }

/* The photo runs to the right edge of the window, and the text lines up with the sections below */
.ab-hero { display: grid; grid-template-columns: 1fr 1fr; }
.ab-hero-text { padding: clamp(2rem, 3.5vw, 3.25rem) clamp(2rem, 4vw, 4rem) clamp(2rem, 3.5vw, 3.25rem) max(1.5rem, calc((100vw - 1240px) / 2 + 1.5rem)); }
.ab h1 { font-size: clamp(2.75rem, 5vw, 4.75rem); }
.ab-hero-text p { font-size: clamp(1rem, 1.2vw, 1.125rem); line-height: 1.55; margin-top: 1.25rem; max-width: 34em; }
.ab-hero-text .ab-owned { font-weight: 600; font-size: 0.95rem; }
.ab-photo { position: relative; min-height: 340px; }
.ab-photo img { object-fit: cover; object-position: 50% 25%; }

.ab-people { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem clamp(2rem, 6vw, 5rem); padding-top: clamp(2.25rem, 4vw, 3.5rem); padding-bottom: clamp(3rem, 6vw, 5rem); }
.ab-people p { margin-top: 0.75rem; font-size: 1.05rem; line-height: 1.6; color: var(--soft); max-width: 32em; }

.ab-make { background: var(--navy); color: #FFF4DC; padding: clamp(3rem, 6vw, 5rem) 0; }
.ab-steps { list-style: none; margin: clamp(1.75rem, 3vw, 2.75rem) 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 2rem clamp(2rem, 4vw, 3.5rem); }
.ab-steps h3 { font-size: clamp(1.7rem, 2.4vw, 2.1rem); }
.ab-steps p { margin-top: 0.7rem; line-height: 1.6; }

.ab-find { padding-top: clamp(3rem, 6vw, 5rem); padding-bottom: clamp(3.5rem, 7vw, 6rem); }
.ab-links { list-style: none; margin: clamp(1.25rem, 2.5vw, 2rem) 0 0; padding: 0; }
.ab-links li { border-top: 1px solid var(--border); }
.ab-links a { display: grid; grid-template-columns: 1fr 1.2fr auto; gap: 0.35rem 2rem; align-items: baseline; padding: 1.25rem 0; color: inherit; text-decoration: none; }
.ab-links h3 { font-size: clamp(1.6rem, 2.3vw, 2rem); letter-spacing: -0.02em; text-decoration: underline transparent; text-decoration-thickness: 2px; text-underline-offset: 0.18em; transition: text-decoration-color 0.15s; }
.ab-links a:hover h3 { text-decoration-color: var(--accent); }
.ab-links p { line-height: 1.55; color: var(--soft); }

@media (max-width: 800px) {
  .ab-hero, .ab-people, .ab-steps { grid-template-columns: 1fr; }
  .ab-hero-text { padding: 2rem 1.5rem; }
  .ab-photo { min-height: 0; height: 56vw; }
  .ab-links a { grid-template-columns: 1fr auto; }
  .ab-links p { grid-row: 2; }
}
`

export default function AboutPage() {
  const years = new Date().getFullYear() - 2015

  return (
    <>
      <Nav />
      <main className="ab">
        <style>{CSS}</style>

        <section className="ab-hero" style={SECTION_COLORS['mini-prints']}>
          <div className="ab-hero-text">
            <h1>We’re Scott and Tammy</h1>
            <p>
              Rocket Boogie Co. is our small art and stationery studio. We’re a husband-and-wife team, and
              we’ve spent {years} years making art together. Our paintings become prints, greeting cards and
              everyday objects that we hope bring a little more joy to the people who receive them.
            </p>
            <p className="ab-owned">We’re a women-owned and AAPI-owned small business.</p>
          </div>
          <div className="ab-photo">
            <Image
              src="/about-booth.jpg"
              alt="Scott and Tammy laughing with two customers at their booth at Accenture’s Lunar New Year Pop-Up Market"
              fill
              priority
              sizes="(max-width: 800px) 100vw, 50vw"
            />
          </div>
        </section>

        <section className="ab-wrap ab-people">
          <div>
            <h2>Scott</h2>
            <p>Scott brings the quirky, fun-loving energy, and dreams up the playful characters that give Rocket Boogie its personality.</p>
          </div>
          <div>
            <h2>Tammy</h2>
            <p>Tammy is the heart of the designs. She adds the beauty, warmth and technical artistry that make each illustration worth keeping.</p>
          </div>
        </section>

        <section className="ab-make">
          <div className="ab-wrap">
            <h2>How we make things</h2>
            <ol className="ab-steps">
              {STEPS.map(({ title, color, text }) => (
                <li key={title}>
                  <h3 style={{ color }}>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="ab-wrap ab-find">
          <h2>Where to find us</h2>
          <ul className="ab-links">
            {LINKS.map(({ title, href, text }) => (
              <li key={href}>
                <Link href={href}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                  <span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  )
}
