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

// The whole page is one wall of tiles that touch, with our art hung between the words.
// Sizes in cqi are a share of the wall's width, so everything scales with it.
const CSS = `
.ab-page { max-width: 1400px; margin: 0 auto; padding: clamp(1.25rem, 2vw, 2rem) 1.5rem clamp(3rem, 5vw, 5rem); }
.ab-frame { container-type: inline-size; border: 1px solid var(--border); border-radius: 1rem; overflow: hidden; }
.ab { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-template-rows: repeat(3, minmax(clamp(300px, 19.5cqi, 440px), auto)); }
.ab h1, .ab h2 { font-weight: 400; letter-spacing: -0.03em; line-height: 1; margin: 0; text-wrap: balance; }
.ab p { margin: 0; line-height: 1.5; text-wrap: pretty; }

.ab-tile { padding: clamp(1.5rem, 2.2cqi, 2.75rem); display: flex; flex-direction: column; justify-content: space-between; gap: 1.25rem; }
.ab-tile h2 { font-size: clamp(2.75rem, 4.4cqi, 5.5rem); }
.ab-tile p { font-size: clamp(1rem, 1.05cqi, 1.2rem); }
.ab-art { position: relative; overflow: hidden; }
.ab-art img { object-fit: cover; }

.ab-hello { grid-column: span 2; justify-content: center; }
.ab h1 { font-size: clamp(2.75rem, 6cqi, 9rem); }
.ab-hello p { font-size: clamp(1rem, 1.2cqi, 1.4rem); max-width: 40em; }

.ab-name { background: #FFE99E; color: #1D3F8F; }
.ab-make { background: #FFF4DC; color: #17324A; grid-column: span 3; justify-content: center; gap: 1rem; padding-block: clamp(2.5rem, 4cqi, 5rem); }
.ab-make h2 { font-size: clamp(1.5rem, 1.8cqi, 2.25rem); letter-spacing: -0.015em; }
.ab-make p { font-family: var(--font-serif), Georgia, serif; font-size: clamp(2rem, 4cqi, 5.5rem); line-height: 1.08; letter-spacing: -0.03em; }

.ab-links { border-top: 1px solid var(--border); grid-column: 1 / -1; align-self: start; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1px; background: var(--border); }
.ab-link { justify-content: flex-start; gap: 0.9rem; color: inherit; text-decoration: none; background: var(--background); transition: background 0.2s; }
.ab-link:hover { background: #FFD648; }
.ab-link:focus-visible { outline-offset: -4px; }
.ab-link h2 { font-size: clamp(2rem, 2.6cqi, 3.5rem); }
.ab-link span { margin-top: auto; font-size: 1.5rem; line-height: 1; transition: transform 0.2s; }
.ab-link:hover span { transform: translateX(6px); }

@media (max-width: 1000px) {
  .ab { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: none; }
  .ab h1 { font-size: clamp(2.75rem, 10vw, 6rem); }
  .ab-links { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ab-hello, .ab-make { grid-column: span 2; }
  .ab-art { min-height: 260px; }
  .ab-woods { grid-column: span 2; min-height: 460px; }
}
@media (max-width: 600px) {
  .ab-page { padding: 0; }
  .ab-frame { border: none; border-radius: 0; }
  .ab-tile, .ab-booth { grid-column: span 2; }
  .ab-tile { gap: 0.9rem; }
  .ab-art { min-height: 0; aspect-ratio: 1; }
  .ab-links { grid-template-columns: minmax(0, 1fr); }
  .ab-links .ab-tile { grid-column: auto; }
  .ab-booth, .ab-woods { aspect-ratio: 3 / 2; }
  .ab-hello { order: -4; }
  .ab-booth { order: -3; }
  .ab-scott, .ab-tammy { order: -2; }
  .ab-valley, .ab-sun { order: -1; }
}
`

export default function AboutPage() {
  const years = new Date().getFullYear() - 2015

  return (
    <>
      <Nav />
      <main className="ab-page">
        <style>{CSS}</style>
        <div className="ab-frame">
          <div className="ab">
            <section className="ab-tile ab-hello" style={SECTION_COLORS.prints}>
              <h1>We’re Scott and Tammy</h1>
              <p>
                We’re the husband-and-wife team behind Rocket Boogie Co., a small art and stationery studio.
                We’ve spent {years} years making art together, and our paintings become prints, greeting cards
                and everyday objects that we hope bring a little more joy to the people who receive them.
              </p>
              <p>We’re a women-owned and AAPI-owned small business.</p>
            </section>
            <div className="ab-art ab-booth">
              <Image
                src="/about-booth.jpg"
                alt="Scott and Tammy laughing with two customers at their booth at Accenture’s Lunar New Year Pop-Up Market"
                fill
                priority
                sizes="(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 33vw"
                style={{ objectPosition: '54% 50%' }}
              />
            </div>
            <div className="ab-art ab-valley">
              <Image src="/collections/california-yosemite.webp" alt="Our painting of Yosemite, with a waterfall and a family of bears" fill priority sizes="(max-width: 1000px) 50vw, 25vw" style={{ objectPosition: '50% 80%' }} />
            </div>

            <section className="ab-tile ab-scott" style={SECTION_COLORS['sticker-packs']}>
              <h2>Scott</h2>
              <p>Scott brings the quirky, fun-loving energy, and dreams up the playful characters that give Rocket Boogie its personality.</p>
            </section>
            <div className="ab-art ab-sun">
              <Image src="/homepage/happy-sun.webp" alt="Our painting of a smiling sun on a coral sky" fill priority sizes="(max-width: 1000px) 50vw, 33vw" />
            </div>
            <section className="ab-tile ab-tammy" style={SECTION_COLORS.stickers}>
              <h2>Tammy</h2>
              <p>Tammy is the heart of the designs. She adds the beauty, warmth and technical artistry that make each illustration worth keeping.</p>
            </section>
            <section className="ab-tile ab-name">
              <h2>Our name</h2>
              <p>We wanted a name that was as fun as our art, and Rocket Boogie made us smile.</p>
            </section>

            <div className="ab-art ab-woods">
              <Image src="/collections/california-muir-woods.webp" alt="Our painting of a stream running through the redwoods in Muir Woods" fill sizes="(max-width: 1000px) 100vw, 25vw" style={{ objectPosition: '50% 70%' }} />
            </div>
            <section className="ab-tile ab-make">
              <h2>How we make things</h2>
              <p>
                Every design begins as an original painting in gouache or watercolor. We print the art in our
                San Francisco Bay Area studio, where we also cut and laminate the stickers, and score and pack the cards ourselves.
              </p>
            </section>

            <nav className="ab-links" aria-label="Where to find us">
              {LINKS.map(({ title, href, text }) => (
                <Link key={href} href={href} className="ab-tile ab-link">
                  <h2>{title}</h2>
                  <p>{text}</p>
                  <span aria-hidden="true">→</span>
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </main>
    </>
  )
}
