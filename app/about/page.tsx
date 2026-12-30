import Image from 'next/image'
import Link from 'next/link'
import Nav from '@/components/Nav'

export const metadata = {
  title: 'About Us | Rocket Boogie Co.',
  description: 'Scott and Tammy create original watercolor and gouache art in San Francisco.',
}

const LINKS = [
  { title: 'Shop our art', href: '/shop', text: 'Browse our prints, greeting cards, stickers and more.' },
  { title: 'Meet us at a market', href: '/events', text: 'We’re at Bay Area markets all year, and at holiday shows in November and December.' },
  { title: 'Carry us in your shop', href: '/wholesale', text: 'You can order wholesale directly from us or through Faire.' },
  { title: 'Invite us to your office', href: '/contact', text: 'We set up pop-ups for companies, so send us a note about yours.' },
]

// Every card is words on a color from the shop next to a picture that goes with them.
// There is one ink color, one gap, one corner size, and four sizes of type.
const CSS = `
.ab { --ink: #17324A; --gap: 1rem; --pad: clamp(1.5rem, 3vw, 2.75rem); color: var(--ink); max-width: 1400px; margin: 0 auto; padding: clamp(1rem, 2vw, 1.75rem) 1.5rem clamp(3.5rem, 6vw, 5.5rem); display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: var(--gap); }
.ab h1, .ab h2, .ab h3 { font-weight: 400; line-height: 1; margin: 0; text-wrap: balance; }
.ab h1 { font-size: clamp(2.75rem, 6vw, 5.25rem); letter-spacing: -0.035em; }
.ab h2 { font-size: clamp(2.25rem, 3.2vw, 2.75rem); letter-spacing: -0.025em; }
.ab h3 { font-size: 1.625rem; letter-spacing: -0.015em; }
.ab p { margin: 0; font-size: 1.0625rem; line-height: 1.6; text-wrap: pretty; }

.ab-card { display: grid; border-radius: 1rem; overflow: hidden; }
.ab-words { padding: var(--pad); display: flex; flex-direction: column; justify-content: center; gap: 1rem; }
.ab-picture { position: relative; }
.ab-picture img { object-fit: cover; }
/* A faint edge, so the white sky in the booth photo doesn't melt into the page */
.ab-card { position: relative; }
.ab-card::after { content: ''; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 1px rgba(23, 50, 74, 0.1); pointer-events: none; }

.ab-hello { grid-column: 1 / -1; grid-template-columns: 7fr 5fr; min-height: clamp(360px, 29vw, 410px); background: #8FD6EE; }
.ab-hello p, .ab-make p { max-width: 38em; }
.ab-hello .ab-owned { font-weight: 600; }
.ab-person { grid-column: span 6; grid-template-columns: 1fr 1fr; min-height: 300px; }
.ab-person .ab-words { padding: 2rem clamp(1.5rem, 2vw, 1.75rem); justify-content: flex-start; }
.ab-make { grid-column: 1 / -1; grid-template-columns: 5fr 7fr; min-height: 380px; background: #FFE08A; }

.ab-links { grid-column: 1 / -1; list-style: none; margin: clamp(2rem, 4vw, 3.5rem) 0 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 2.25rem clamp(1.5rem, 3vw, 2.75rem); }
.ab-links a { display: block; height: 100%; border-top: 2px solid var(--ink); padding-top: 1.1rem; color: inherit; text-decoration: none; }
.ab-links h3 { display: flex; justify-content: space-between; gap: 0.75rem; }
.ab-links span { font-family: var(--font-sans); font-size: 1.25rem; transition: transform 0.2s; }
.ab-links a:hover span { transform: translateX(4px); }
.ab-links p { margin-top: 0.6rem; font-size: 1rem; line-height: 1.55; }

@media (max-width: 1000px) {
  .ab-person { grid-template-columns: 1fr; grid-template-rows: 240px 1fr; min-height: 0; }
  .ab-person .ab-picture { order: -1; }
  .ab-person .ab-words { padding: 1.5rem; }
  .ab-links { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 700px) {
  .ab { padding-inline: 1rem; }
  .ab-hello, .ab-make { grid-template-columns: 1fr; min-height: 0; }
  .ab-person { grid-column: 1 / -1; grid-template-rows: auto; }
  .ab-picture { aspect-ratio: 3 / 2; }
}
@media (max-width: 520px) { .ab-links { grid-template-columns: 1fr; gap: 1.75rem; } }
`

export default function AboutPage() {
  const years = new Date().getFullYear() - 2015

  return (
    <>
      <Nav />
      <main className="ab">
        <style>{CSS}</style>

        <section className="ab-card ab-hello">
          <div className="ab-words">
            <h1>We’re Scott and Tammy</h1>
            <p>
              We’re the husband-and-wife team behind Rocket Boogie Co., a small art and stationery studio.
              We’ve spent {years} years making art together, and we hope it brings a little more joy to the people
              who receive it.
            </p>
            <p>We wanted a name that was as fun as our art, and Rocket Boogie made us smile.</p>
            <p className="ab-owned">We’re a women-owned and AAPI-owned small business.</p>
          </div>
          <div className="ab-picture">
            <Image
              src="/about-booth.jpg"
              alt="Scott and Tammy laughing with two customers at their booth at Accenture’s Lunar New Year Pop-Up Market"
              fill
              priority
              sizes="(max-width: 700px) 100vw, 640px"
              style={{ objectPosition: '44% 50%' }}
            />
          </div>
        </section>

        <section className="ab-card ab-person" style={{ background: '#CDB4F0' }}>
          <div className="ab-words">
            <h2>Scott</h2>
            <p>Scott brings the quirky, fun-loving energy, and dreams up the playful characters that give Rocket Boogie its personality.</p>
          </div>
          <div className="ab-picture">
            <Image src="/homepage/happy-sun.webp" alt="Our painting of a smiling sun on a coral sky" fill priority sizes="(max-width: 700px) 100vw, 480px" />
          </div>
        </section>

        <section className="ab-card ab-person" style={{ background: '#F9B7C4' }}>
          <div className="ab-words">
            <h2>Tammy</h2>
            <p>Tammy is the heart of the designs. She adds the beauty, warmth and technical artistry that make each illustration worth keeping.</p>
          </div>
          <div className="ab-picture">
            <Image src="/collections/california-yosemite.webp" alt="Our painting of Yosemite, with a waterfall and a family of bears" fill priority sizes="(max-width: 700px) 100vw, 480px" style={{ objectPosition: '50% 80%' }} />
          </div>
        </section>

        <section className="ab-card ab-make">
          <div className="ab-picture">
            <Image src="/collections/california-muir-woods.webp" alt="Our painting of a stream running through the redwoods in Muir Woods" fill sizes="(max-width: 700px) 100vw, 580px" style={{ objectPosition: '50% 75%' }} />
          </div>
          <div className="ab-words">
            <h2>From our paintings to your mailbox</h2>
            <p>Every design begins as an original painting in gouache or watercolor.</p>
            <p>
              We print the art in our San Francisco Bay Area studio, where we also cut and laminate the
              stickers, and score and pack the cards ourselves.
            </p>
          </div>
        </section>

        <ul className="ab-links">
          {LINKS.map(({ title, href, text }) => (
            <li key={href}>
              <Link href={href}>
                <h3>{title}<span aria-hidden="true">→</span></h3>
                <p>{text}</p>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  )
}
