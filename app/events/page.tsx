import type { CSSProperties } from 'react'
import Image from 'next/image'
import Nav from '@/components/Nav'

export const revalidate = 3600 // so an event moves to the past list by itself

export const metadata = {
  title: 'Events | Rocket Boogie Co.',
  description: 'Find us at craft fairs and pop-ups across California.',
}

type Event = {
  name: string
  date: string // like 2026-02-26
  city: string
  details?: string // hours or address, only shown while the event is coming up
}

// Add events here in any order. The page sorts them into upcoming and past.
const EVENTS: Event[] = [
  { name: 'SJMADE Holiday Fair', date: '2026-11-27', city: 'Santa Clara' },
  { name: 'Accenture Pop-up Market', date: '2026-02-26', city: 'San Francisco' },
  { name: 'SJMADE Winter Wonder Market', date: '2025-12-13', city: 'San José' },
  { name: 'LinkedIn Asian Maker Market', date: '2025-12-11', city: 'San Francisco' },
  { name: 'SJMADE ILLO Mart', date: '2025-09-27', city: 'San José' },
  { name: 'MAUM Market at the Ferry Building', date: '2025-09-21', city: 'San Francisco' },
  { name: 'Clear the Shelters Pet Adoption Day', date: '2025-08-23', city: 'Santa Clara County Animal Shelter, San Martin' },
  { name: 'SJMADE Summer Fair', date: '2025-07-19', city: 'Santa Clara' },
  { name: 'Fort Mason Night Market', date: '2025-06-27', city: 'San Francisco' },
  { name: 'Creative Communal Sunshine Soiree', date: '2025-06-14', city: 'Berkeley' },
  { name: 'Renegade Craft', date: '2025-04-26', city: 'Los Angeles' },
  { name: 'Andytown Winter Wonderland-ytown', date: '2017-12-09', city: 'San Francisco' },
]

// Dates are written out at midnight UTC so they never shift by a day
const formatDate = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(date).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' })

// The scalloped edges and the navy come from the banner on our booth
const CSS = `
.ev { --navy: #17324A; }
.ev-wrap { max-width: 1240px; margin: 0 auto; padding: 0 1.5rem; }
.ev h1, .ev h2, .ev h3 { font-weight: 400; letter-spacing: -0.03em; line-height: 1; margin: 0; text-wrap: balance; }
.ev a { color: inherit; font-weight: 600; }

.ev-photo { position: relative; height: clamp(300px, 46vw, 760px); }
.ev-photo img { object-fit: cover; object-position: 50% 37%; }
.ev-scallop { position: absolute; left: 0; right: 0; height: 16px; background: radial-gradient(circle at 50% 100%, var(--edge) 15.5px, transparent 16px) 0 0 / 32px 16px round; }

.ev-top { display: grid; grid-template-columns: 1.15fr 1fr; gap: 3rem clamp(3rem, 8vw, 7rem); padding-top: clamp(2.5rem, 5vw, 4.5rem); padding-bottom: clamp(4rem, 8vw, 7rem); }
.ev h1 { font-size: clamp(3rem, 7vw, 6rem); }
.ev-intro { font-size: 1.1rem; line-height: 1.55; margin: 1.4rem 0 0; color: #55524d; }
.ev-next { align-self: end; }
.ev-next h2 { font-size: 2rem; }
.ev-next p { margin: 0.75rem 0 0; line-height: 1.6; color: #55524d; text-wrap: pretty; }
.ev-next a { color: var(--foreground); }
.ev-dates { list-style: none; margin: 1.5rem 0 0; padding: 0; display: grid; gap: 1.5rem; }
.ev-dates li { display: grid; grid-template-columns: 4.5rem 1fr; gap: 1.25rem; align-items: center; }
.ev-dates time { background: var(--navy); color: #FFF4DC; border-radius: 0.625rem; padding: 0.6rem 0 0.7rem; text-align: center; font-size: 0.85rem; }
.ev-dates b { display: block; font-family: var(--font-serif), Georgia, serif; font-weight: 400; font-size: 2.2rem; line-height: 1; }
.ev-next .ev-dates + p { margin-top: 1.5rem; }
.ev-dates h3 { font-size: 1.5rem; line-height: 1.1; letter-spacing: -0.015em; }
.ev-dates p { margin-top: 0.3rem; line-height: 1.5; }

.ev-past { position: relative; background: var(--navy); color: #FFF4DC; padding: clamp(3rem, 6vw, 5rem) 0 clamp(3.5rem, 7vw, 6rem); }
.ev-past h2 { font-size: clamp(2.2rem, 4vw, 3.5rem); margin-bottom: clamp(2rem, 4vw, 3.5rem); }
.ev-year { display: grid; grid-template-columns: 1fr 3fr; gap: 1rem 2rem; }
.ev-year + .ev-year { margin-top: clamp(2.5rem, 5vw, 4rem); }
.ev-year h3 { font-size: clamp(3rem, 5.5vw, 4.75rem); line-height: 0.8; color: #FFD648; }
.ev-year ul { list-style: none; margin: 0; padding: 0; }
.ev-year li { display: grid; grid-template-columns: 4rem 1fr auto; gap: 0 1rem; align-items: baseline; padding: 0.85rem 0; line-height: 1.4; border-top: 1px solid rgba(255, 244, 220, 0.18); }
.ev-year li:first-child { border-top: none; padding-top: 0; }
.ev-year b { font-weight: 500; font-size: 1.1rem; }
.ev-year time { color: #8FD6EE; }
.ev-year span { opacity: 0.75; }

@media (max-width: 800px) {
  .ev-photo img { object-position: 8% 50%; }
  .ev-top, .ev-year { grid-template-columns: 1fr; }
  .ev-year { gap: 1.5rem; }
  .ev-year li { grid-template-columns: 3.5rem 1fr; gap: 0.15rem 0; }
  .ev-year span { grid-column: 2; }
}
`

export default function EventsPage() {
  // Today in California, written like 2026-02-26
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' })
  const sorted = [...EVENTS].sort((a, b) => a.date.localeCompare(b.date))
  const upcoming = sorted.filter(e => e.date >= today)
  const past = sorted.filter(e => e.date < today).reverse()
  const years = [...new Set(past.map(e => e.date.slice(0, 4)))]

  const instagram = <a href="https://www.instagram.com/rocketboogieco" target="_blank" rel="noopener noreferrer">our Instagram</a>

  return (
    <>
      <Nav />
      <main className="ev">
        <style>{CSS}</style>

        <div className="ev-photo">
          <Image src="/booth-waterfront.webp" alt="Two people looking through prints at the Rocket Boogie Co. booth, with the Bay Bridge behind it" fill priority sizes="100vw" />
          <div className="ev-scallop" style={{ bottom: -1, '--edge': 'var(--background)' } as CSSProperties} />
        </div>

        <div className="ev-wrap ev-top">
          <div>
            <h1>Come see us in person</h1>
            <p className="ev-intro">We set up a booth at craft fairs and pop-ups in California.</p>
          </div>
          <section className="ev-next">
            {upcoming.length > 0 ? (
              <>
                <h2>Where we’ll be next</h2>
                <ul className="ev-dates">
                  {upcoming.map(({ name, date, city, details }) => (
                    <li key={date + name}>
                      <time dateTime={date}>
                        {formatDate(date, { month: 'short' })}
                        <b>{formatDate(date, { day: 'numeric' })}</b>
                      </time>
                      <div>
                        <h3>{name}</h3>
                        <p>{formatDate(date, { weekday: 'long' })} in {city}{details && <><br />{details}</>}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <p>Dates can change, so check {instagram} before you head out.</p>
              </>
            ) : (
              <>
                <h2>We don’t have any dates yet</h2>
                <p>We’ll add our next event here as soon as it’s set. You can also follow {instagram}.</p>
              </>
            )}
          </section>
        </div>

        {past.length > 0 && (
          <section className="ev-past">
            <div className="ev-scallop" style={{ top: -15, '--edge': 'var(--navy)' } as CSSProperties} />
            <div className="ev-wrap">
              <h2>Where we’ve been</h2>
              {years.map(year => (
                <div key={year} className="ev-year">
                  <h3>{year}</h3>
                  <ul>
                    {past.filter(e => e.date.startsWith(year)).map(({ name, date, city }) => (
                      <li key={date + name}>
                        <time dateTime={date}>{formatDate(date, { month: 'short' })}</time>
                        <b>{name}</b>
                        <span>{city}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  )
}
