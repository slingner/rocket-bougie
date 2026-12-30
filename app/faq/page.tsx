import type { ReactNode } from 'react'
import Link from 'next/link'
import InfoPage, { InfoSection } from '@/components/InfoPage'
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

export default function FaqPage() {
  return (
    <InfoPage
      title="Frequently asked questions"
      intro="Here are answers about orders, shipping and our shop."
      colors={SECTION_COLORS.stickers}
      end={<>If you have another question, email us at {emailLink} and we’ll get back to you in 1 to 2 business days.</>}
    >
      {SECTIONS.map(({ heading, colors, items }) => (
        <InfoSection key={heading} heading={heading} colors={colors}>
          <dl className="info-list">
            {items.map(({ q, a }) => (
              <div key={q}>
                <dt>{q}</dt>
                <dd>{a}</dd>
              </div>
            ))}
          </dl>
        </InfoSection>
      ))}
    </InfoPage>
  )
}
