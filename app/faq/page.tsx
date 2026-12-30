/* eslint-disable @next/next/no-img-element -- small pictures that are already sized */
import type { ReactNode } from 'react'
import Link from 'next/link'
import Nav from '@/components/Nav'
import { FREE_SHIPPING_THRESHOLD } from '@/lib/shipping'
import { SECTION_COLORS } from '@/lib/wholesale-terms'

export const metadata = {
  title: 'FAQ | Rocket Boogie Co.',
  description: 'Answers to common questions about our shop, shipping, cancellations and returns.',
}

const EMAIL = 'hello@rocketboogie.com'
const emailLink = <a href={`mailto:${EMAIL}`}>{EMAIL}</a>

type Section = {
  id: string
  heading: string
  image: string // a cutout in public/deals
  colors: { background: string; color: string }
  items: { q: string; a: ReactNode }[]
}

// Keep the shipping and returns answers in step with /shipping, /refunds and checkout
const SECTIONS: Section[] = [
  {
    id: 'shipping',
    heading: 'Shipping',
    image: 'moon-rabbit',
    colors: SECTION_COLORS.prints,
    items: [
      {
        q: 'When will my order arrive?',
        a: 'We take a couple of days to pack your order, and then it usually arrives in 5 to 7 business days by USPS.',
      },
      {
        q: 'How much is shipping?',
        a: `Shipping is free on orders of $${FREE_SHIPPING_THRESHOLD} or more before tax. For smaller orders, the cost depends on what you buy, and you’ll see it at checkout before you pay.`,
      },
      {
        q: 'How do I track my order?',
        a: 'We’ll email you when your order ships. If your package has tracking, the link will be in that email.',
      },
      {
        q: 'Do you ship outside the U.S.?',
        a: 'We only ship to U.S. addresses right now.',
      },
      {
        q: 'Can I pick up my order?',
        a: <>Sometimes you can pick it up at one of our events. Please email us at {emailLink} before you order so we can check.</>,
      },
    ],
  },
  {
    id: 'returns',
    heading: 'Cancellations & returns',
    image: 'egg-tart',
    colors: SECTION_COLORS.more,
    items: [
      {
        q: 'Can I cancel my order?',
        a: <>Yes, you can cancel within 24 hours as long as your order hasn’t shipped. Email your order number to {emailLink} as soon as you can.</>,
      },
      {
        q: 'What if my order arrives damaged?',
        a: <>Email us at {emailLink} within 7 days of getting it. Send your order number and a photo of the damage, and we’ll make it right.</>,
      },
      {
        q: 'Can I return something?',
        a: 'We only accept returns for items that arrive damaged.',
      },
    ],
  },
  {
    id: 'about',
    heading: 'About us',
    image: 'dancing-poppy',
    colors: SECTION_COLORS['mini-prints'],
    items: [
      {
        q: 'Where are your products made?',
        a: 'We make them in our studio in the San Francisco Bay Area. We print the art, cut and laminate the stickers, and score and pack the cards ourselves.',
      },
      {
        q: 'Do you sell in person?',
        a: <>Yes, we set up a booth at craft fairs and pop-ups in California. Our <Link href="/events">events page</Link> has the next dates when we have them.</>,
      },
      {
        q: 'Where does the name Rocket Boogie come from?',
        a: 'We wanted a name that was as fun as our art, and Rocket Boogie made us smile.',
      },
    ],
  },
]

const HERO_ART = ['croissant', 'eclair', 'palmier', 'canele', 'cream-puff']

const CSS = `
.faq-wrap { max-width: 1200px; margin: 0 auto; padding: 0 1.5rem; }
.faq h1, .faq h2 { font-weight: 400; letter-spacing: -0.03em; line-height: 1; margin: 0; text-wrap: balance; }
.faq a { color: inherit; }

.faq-hero { overflow: hidden; text-align: center; }
.faq-hero .faq-wrap { padding-top: clamp(3rem, 6vw, 5rem); }
.faq-hero h1 { font-size: clamp(2.9rem, 6.4vw, 5.75rem); }
.faq-hero p { font-size: clamp(1rem, 1.3vw, 1.2rem); line-height: 1.5; margin: 1.25rem auto 1.75rem; max-width: 32em; text-wrap: balance; }
.faq-jumps { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.75rem; }
.faq .faq-button { display: inline-block; padding: 0.8rem 1.4rem; border-radius: 0.625rem; border: 1.5px solid currentColor; font-weight: 600; font-size: 0.95rem; text-decoration: none; transition: opacity 0.15s; }
.faq .faq-button:hover { opacity: 0.75; }

/* The pastries peek over the bottom edge of the hero, and hop up when you point at them */
.faq-hero-art { display: flex; justify-content: center; align-items: flex-end; gap: clamp(0.6rem, 2.5vw, 2.25rem); margin: clamp(2rem, 4vw, 3rem) 0 -28px; }
.faq-hero-art img { flex: 0 1 auto; min-width: 0; width: 128px; height: auto; transform: rotate(var(--tilt)); }
.faq-hero-art img:nth-child(odd) { --tilt: -5deg; }
.faq-hero-art img:nth-child(even) { --tilt: 5deg; }
.faq-hero-art img:nth-child(1) { width: 165px; }
.faq-hero-art img:nth-child(3) { width: 145px; }
.faq-hero-art img, .faq-title img { filter: drop-shadow(0 2px 4px rgba(40, 20, 0, 0.22)); transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1); }

.faq-sections { padding-top: clamp(2.5rem, 5vw, 4.5rem); padding-bottom: clamp(3.5rem, 6vw, 5.5rem); display: grid; gap: clamp(2.5rem, 4vw, 3.5rem); }
.faq-section { display: grid; grid-template-columns: 340px 1fr; gap: clamp(2rem, 4.5vw, 4rem); scroll-margin-top: 110px; }
.faq-title { border-radius: 1rem; padding: 1.6rem; min-height: 330px; display: flex; flex-direction: column; overflow: hidden; }
.faq-title h2 { font-size: clamp(2.1rem, 3.2vw, 2.75rem); font-style: italic; }
.faq-title img { width: 200px; height: auto; margin: auto; transform: rotate(-5deg); }
.faq-section:nth-child(even) .faq-title img { transform: rotate(5deg); }
.faq-list { margin: 0; align-self: center; }
.faq-list > div { padding: 1.4rem 0; border-top: 1px solid var(--border); }
.faq-list > div:first-child { border-top: none; }
.faq-list dt { font-family: var(--font-serif), Georgia, serif; font-size: clamp(1.45rem, 2vw, 1.7rem); line-height: 1.15; letter-spacing: -0.015em; }
.faq-list dd { margin: 0.5rem 0 0; font-size: 1rem; line-height: 1.6; max-width: 38em; color: #55524d; text-wrap: pretty; }
.faq-list a { color: var(--foreground); font-weight: 600; }

.faq-end { overflow: hidden; }
.faq-end .faq-wrap { display: flex; align-items: center; justify-content: center; gap: clamp(2rem, 7vw, 6rem); padding-top: 3rem; padding-bottom: 3rem; }
.faq-end h2 { font-size: clamp(2.2rem, 4vw, 3.5rem); }
.faq-end p { font-size: 1.05rem; line-height: 1.5; margin: 1rem 0 1.5rem; }
.faq-end img { width: min(300px, 34vw); height: auto; transform: rotate(4deg); filter: drop-shadow(0 2px 4px rgba(40, 20, 0, 0.22)); }

@media (hover: hover) {
  .faq-hero-art img:hover { transform: translateY(-18px) rotate(calc(var(--tilt) * -1)); }
  .faq-section .faq-title:hover img { transform: rotate(5deg) scale(1.05); }
  .faq-section:nth-child(even) .faq-title:hover img { transform: rotate(-5deg) scale(1.05); }
}
@media (max-width: 800px) {
  .faq-hero-art { margin-bottom: -12px; }
  .faq-section { grid-template-columns: 1fr; gap: 0.5rem; }
  .faq-title { min-height: 0; flex-direction: row; align-items: center; justify-content: space-between; gap: 1rem; padding: 1.1rem 1.4rem; }
  .faq-title img { width: 104px; margin: 0; }
  .faq-end .faq-wrap { flex-direction: column-reverse; text-align: center; gap: 1.75rem; }
  .faq-end img { width: 210px; }
}
@media (prefers-reduced-motion: reduce) { .faq-hero-art img, .faq-title img { transition: none; } }
`

export default function FaqPage() {
  return (
    <>
      <Nav />
      <main className="faq">
        <style>{CSS}</style>

        <section className="faq-hero" style={SECTION_COLORS.stickers}>
          <div className="faq-wrap">
            <h1>What would you like to know?</h1>
            <p>Here are answers to common questions about orders, shipping and our little shop.</p>
            <nav className="faq-jumps" aria-label="FAQ sections">
              {SECTIONS.map(({ id, heading }) => (
                <a key={id} href={`#${id}`} className="faq-button">{heading}</a>
              ))}
            </nav>
            <div className="faq-hero-art" aria-hidden>
              {HERO_ART.map(image => <img key={image} src={`/deals/${image}.webp`} alt="" />)}
            </div>
          </div>
        </section>

        <div className="faq-wrap faq-sections">
          {SECTIONS.map(({ id, heading, image, colors, items }) => (
            <section key={id} id={id} className="faq-section">
              <div className="faq-title" style={colors}>
                <h2>{heading}</h2>
                <img src={`/deals/${image}.webp`} alt="" />
              </div>
              <dl className="faq-list">
                {items.map(({ q, a }) => (
                  <div key={q}>
                    <dt>{q}</dt>
                    <dd>{a}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>

        <section className="faq-end" style={SECTION_COLORS.cards}>
          <div className="faq-wrap">
            <div>
              <h2>Do you have another question?</h2>
              <p>Send us an email and we’ll get back to you in 1 to 2 business days.</p>
              <a href={`mailto:${EMAIL}`} className="faq-button">{EMAIL}</a>
            </div>
            <img src="/deals/cali-bear.webp" alt="" />
          </div>
        </section>
      </main>
    </>
  )
}
