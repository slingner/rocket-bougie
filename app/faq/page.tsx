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
  heading: string
  colors: { background: string; color: string }
  items: { q: string; a: ReactNode }[]
}

// Keep the shipping and returns answers in step with /shipping, /refunds and checkout
const SECTIONS: Section[] = [
  {
    heading: 'Shipping',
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
    heading: 'Cancellations & returns',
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
    heading: 'About us',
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

const CSS = `
.faq-wrap { max-width: 1080px; margin: 0 auto; padding: 0 1.5rem; }
.faq h1, .faq h2 { font-weight: 400; line-height: 1; margin: 0; text-wrap: balance; }
.faq a { color: inherit; font-weight: 600; }

.faq-hero .faq-wrap { padding-top: clamp(2.5rem, 5vw, 4rem); padding-bottom: clamp(2.5rem, 5vw, 4rem); }
.faq h1 { font-size: clamp(2.5rem, 5vw, 4rem); letter-spacing: -0.03em; }
.faq-hero p { font-size: 1.05rem; line-height: 1.5; margin: 1rem 0 0; }

.faq-section { display: grid; grid-template-columns: 260px 1fr; gap: 3rem; padding: clamp(2.5rem, 5vw, 3.75rem) 0; border-bottom: 1px solid var(--border); }
.faq-section h2 { justify-self: start; align-self: start; padding: 0.5rem 0.9rem 0.6rem; border-radius: 0.625rem; font-size: 1.5rem; letter-spacing: -0.015em; }
.faq-list { margin: 0; display: grid; gap: 2rem; }
.faq-list dt { font-family: var(--font-serif), Georgia, serif; font-size: 1.5rem; line-height: 1.2; letter-spacing: -0.015em; }
.faq-list dd { margin: 0.4rem 0 0; line-height: 1.6; max-width: 38em; color: #55524d; text-wrap: pretty; }
.faq-list a { color: var(--foreground); }

.faq-end { padding: clamp(2.5rem, 5vw, 3.75rem) 0 clamp(3.5rem, 6vw, 5rem); line-height: 1.6; margin: 0; }

@media (max-width: 800px) {
  .faq-section { grid-template-columns: 1fr; gap: 1.5rem; }
}
`

export default function FaqPage() {
  return (
    <>
      <Nav />
      <main className="faq">
        <style>{CSS}</style>

        <section className="faq-hero" style={SECTION_COLORS.stickers}>
          <div className="faq-wrap">
            <h1>Frequently asked questions</h1>
            <p>Here are answers about orders, shipping and our shop.</p>
          </div>
        </section>

        <div className="faq-wrap">
          {SECTIONS.map(({ heading, colors, items }) => (
            <section key={heading} className="faq-section">
              <h2 style={colors}>{heading}</h2>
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
          <p className="faq-end">
            If you have another question, email us at {emailLink} and we’ll get back to you in 1 to 2 business days.
          </p>
        </div>
      </main>
    </>
  )
}
