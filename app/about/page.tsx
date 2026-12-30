import Image from 'next/image'
import Link from 'next/link'
import Nav from '@/components/Nav'
import { SECTION_COLORS } from '@/lib/wholesale-terms'

export const metadata = {
  title: 'About Us | Rocket Boogie Co.',
  description: 'Scott and Tammy create original watercolor and gouache art in San Francisco.',
}

const STEPS = [
  { title: 'We paint it', section: 'stickers', text: 'Every design begins as an original painting in gouache or watercolor.' },
  { title: 'We print it', section: 'mini-prints', text: 'We print the art ourselves in our studio in the San Francisco Bay Area.' },
  { title: 'We finish it', section: 'prints', text: 'We cut and laminate the stickers, and score and pack the cards.' },
]

const PAINTINGS = [
  { src: '/collections/california-muir-woods.webp', alt: 'Painting of a stream running between redwood trees' },
  { src: '/collections/california-yosemite.webp', alt: 'Painting of a waterfall and bears in a mountain valley' },
]

const LINKS = [
  { title: 'Shop our art', href: '/shop', text: 'Browse our prints, greeting cards, stickers and more.' },
  { title: 'Meet us at a market', href: '/events', text: 'We’re at Bay Area markets through the year, and at holiday shows in November and December.' },
  { title: 'Carry us in your shop', href: '/wholesale', text: 'You can order wholesale directly from us or through Faire.' },
  { title: 'Invite us to your office', href: '/contact', text: 'We set up pop-ups for companies, so send us a note about yours.' },
]

// Laid out to match the wholesale page
const CSS = `
.ab-wrap { max-width: 1400px; margin: 0 auto; padding: 0 1.5rem; }
.ab h1, .ab h2, .ab h3 { font-weight: 400; letter-spacing: -0.03em; line-height: 1; margin: 0; text-wrap: balance; }
.ab h2 { font-size: clamp(2rem, 3.6vw, 3.25rem); }
.ab p { margin: 0; text-wrap: pretty; }

.ab-hero { overflow: hidden; }
.ab-hero-inner { display: grid; grid-template-columns: 1.05fr 1fr; align-items: center; gap: 2rem; min-height: 430px; }
.ab-hero-text { padding: 2.5rem 0; }
.ab h1 { font-size: clamp(2.9rem, 5.2vw, 5rem); }
.ab-hero-text p { font-size: clamp(1rem, 1.3vw, 1.2rem); line-height: 1.5; margin: 1.2rem 0 1.6rem; max-width: 31em; }
.ab-buttons { display: flex; flex-wrap: wrap; gap: 0.75rem; }
.ab-button { padding: 0.85rem 1.5rem; border-radius: 0.625rem; border: 1.5px solid currentColor; color: inherit; font-weight: 600; font-size: 0.95rem; text-decoration: none; transition: opacity 0.15s; }
.ab-button:hover { opacity: 0.8; }
.ab-button-main { background: var(--accent); border-color: var(--accent-border); color: var(--foreground); }

/* The booth photo, drawn as a print with a painting peeking out behind it */
.ab-photos { position: relative; justify-self: center; width: min(470px, 36vw); aspect-ratio: 3 / 2; }
.ab-print { position: absolute; background: #FFF; padding: 12px; border-radius: 0.6rem; box-shadow: 0 14px 34px rgba(23, 50, 74, 0.24); }
.ab-print span { position: relative; display: block; width: 100%; height: 100%; }
.ab-print img { object-fit: cover; border-radius: 0.25rem; }
.ab-booth { inset: 0; transform: translateX(-5%) rotate(-3deg); }
.ab-behind { width: 54%; height: 104%; right: -9%; top: -3%; transform: rotate(8deg); }

.ab-cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; padding-top: clamp(1.5rem, 2.5vw, 2.25rem); padding-bottom: clamp(3.5rem, 6vw, 5.5rem); }
.ab-card { border-radius: 1rem; padding: 1.4rem 1.4rem 1.6rem; }
.ab-card h2 { font-size: 2rem; font-style: italic; letter-spacing: -0.02em; margin-bottom: 0.7rem; }
.ab-card p { line-height: 1.5; }

.ab-how { background: #FFF; border-block: 1px solid var(--border); padding: clamp(3.5rem, 6vw, 5.5rem) 0; }
.ab-how-inner { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(2.5rem, 6vw, 6rem); align-items: center; }
.ab-steps { list-style: none; margin: 2.25rem 0 0; padding: 0; display: grid; gap: 1.75rem; }
.ab-steps li { display: grid; grid-template-columns: 2.6rem 1fr; column-gap: 1.1rem; }
.ab-steps b { grid-row: span 2; display: grid; place-items: center; width: 2.6rem; height: 2.6rem; border-radius: 50%; font-family: var(--font-serif), Georgia, serif; font-weight: 400; font-size: 1.45rem; }
.ab-steps h3 { font-family: inherit; font-size: 1.1rem; font-weight: 600; letter-spacing: 0; line-height: 1.3; }
.ab-steps p { margin-top: 0.25rem; line-height: 1.55; color: #55524d; max-width: 28em; }
.ab-paintings { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
.ab-paintings span { position: relative; aspect-ratio: 4 / 5; border-radius: 1rem; overflow: hidden; }
.ab-paintings img { object-fit: cover; }

.ab-find { padding-top: clamp(3.5rem, 6vw, 5.5rem); padding-bottom: clamp(3.5rem, 6vw, 5.5rem); }
.ab-links { list-style: none; margin: 2rem 0 0; padding: 0; display: grid; grid-template-columns: repeat(4, 1fr); border: 1px solid var(--border); border-radius: 1rem; background: #FFF; overflow: hidden; }
.ab-links li + li { border-left: 1px solid var(--border); }
.ab-links a { display: block; height: 100%; padding: 1.5rem; color: inherit; text-decoration: none; transition: background 0.15s; }
.ab-links a:hover { background: var(--muted); }
.ab-links a:focus-visible { outline-offset: -3px; border-radius: 1rem; }
.ab-links h3 { font-size: 1.6rem; letter-spacing: -0.02em; line-height: 1.1; }
.ab-links p { margin-top: 0.6rem; font-size: 0.95rem; line-height: 1.55; color: #55524d; }

@media (max-width: 1000px) {
  .ab-cards, .ab-links { grid-template-columns: 1fr 1fr; }
  .ab-links li:nth-child(odd) { border-left: none; }
  .ab-links li:nth-child(n + 3) { border-top: 1px solid var(--border); }
}
@media (max-width: 800px) {
  .ab-hero-inner, .ab-how-inner { grid-template-columns: 1fr; gap: 0; }
  .ab-hero-text { padding: 2rem 0 1.75rem; }
  .ab-photos { width: min(270px, 70vw); margin-bottom: 2.5rem; }
  .ab-print { padding: 8px; }
  .ab-paintings { margin-top: 2.5rem; }
}
@media (max-width: 560px) {
  .ab-cards, .ab-links { grid-template-columns: 1fr; }
  .ab-cards { gap: 0.75rem; }
  .ab-links li + li { border-left: none; border-top: 1px solid var(--border); }
}
`

export default function AboutPage() {
  const years = new Date().getFullYear() - 2015

  const cards = [
    { title: 'Scott', section: 'stickers', text: 'Scott brings the quirky, fun-loving energy, and dreams up the playful characters that give Rocket Boogie its personality.' },
    { title: 'Tammy', section: 'sticker-packs', text: 'Tammy is the heart of the designs. She adds the beauty, warmth and technical artistry that make each illustration worth keeping.' },
    { title: 'Our name', section: 'mini-prints', text: 'We wanted a name that was as fun as our art, and Rocket Boogie made us smile.' },
    { title: 'Our business', section: 'cards', text: `We’re a women-owned and AAPI-owned small business, and we’ve spent ${years} years making art together.` },
  ]

  return (
    <>
      <Nav />
      <main className="ab">
        <style>{CSS}</style>

        <section className="ab-hero" style={SECTION_COLORS.prints}>
          <div className="ab-wrap ab-hero-inner">
            <div className="ab-hero-text">
              <h1>We’re Scott and Tammy</h1>
              <p>
                We’re the husband-and-wife team behind Rocket Boogie Co., a small art and stationery studio.
                Our paintings become prints, greeting cards and everyday objects that we hope bring a little
                more joy to the people who receive them.
              </p>
              <div className="ab-buttons">
                <Link href="/shop" className="ab-button ab-button-main">Shop our art</Link>
                <Link href="/events" className="ab-button">See our events</Link>
              </div>
            </div>
            <div className="ab-photos">
              <div className="ab-print ab-behind">
                <span><Image src="/homepage/happy-sun.webp" alt="" fill sizes="384px" /></span>
              </div>
              <div className="ab-print ab-booth">
                <span>
                  <Image
                    src="/about-booth.jpg"
                    alt="Scott and Tammy laughing with two customers at their booth at Accenture’s Lunar New Year Pop-Up Market"
                    fill
                    priority
                    sizes="(max-width: 800px) 270px, 470px"
                  />
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="ab-wrap ab-cards" aria-label="About us">
          {cards.map(({ title, section, text }) => (
            <div key={title} className="ab-card" style={SECTION_COLORS[section]}>
              <h2>{title}</h2>
              <p>{text}</p>
            </div>
          ))}
        </section>

        <section className="ab-how">
          <div className="ab-wrap ab-how-inner">
            <div>
              <h2>How we make things</h2>
              <ol className="ab-steps">
                {STEPS.map(({ title, section, text }, i) => (
                  <li key={title}>
                    <b style={SECTION_COLORS[section]}>{i + 1}</b>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </li>
                ))}
              </ol>
            </div>
            <div className="ab-paintings">
              {PAINTINGS.map(({ src, alt }) => (
                <span key={src}><Image src={src} alt={alt} fill sizes="(max-width: 800px) 50vw, 330px" /></span>
              ))}
            </div>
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
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  )
}
