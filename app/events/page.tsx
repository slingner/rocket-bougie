import Image from 'next/image'
import Nav from '@/components/Nav'

export const dynamic = 'force-dynamic' // so an event moves to the past list by itself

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

// The scalloped edge and the navy come from the banner on our booth
const CSS = `
.ev { --navy: #17324A; }
.ev-wrap { max-width: 1240px; margin: 0 auto; padding: 0 1.5rem; }
.ev h1, .ev h2, .ev h3 { font-weight: 400; letter-spacing: -0.03em; line-height: 1; margin: 0; text-wrap: balance; }
.ev a { color: inherit; font-weight: 600; }

.ev-top { display: grid; grid-template-columns: 1fr 1fr; align-items: center; gap: 2rem clamp(2rem, 5vw, 4.5rem); padding-top: clamp(1.75rem, 3vw, 2.5rem); padding-bottom: clamp(3rem, 4.5vw, 3.75rem); }
.ev h1 { font-size: clamp(2.75rem, 5vw, 4.25rem); }
.ev-intro { font-size: 1.1rem; line-height: 1.55; margin: 1rem 0 0; color: #55524d; text-wrap: balance; }
.ev-photo { position: relative; aspect-ratio: 3 / 2; border-radius: 1rem; overflow: hidden; }
.ev-photo img { object-fit: cover; object-position: 8% 50%; }
.ev-next { margin-top: 1.75rem; padding-top: 1.75rem; border-top: 1px solid var(--border); }
.ev-next h2 { font-size: 1.75rem; }
.ev-next p { margin: 0.6rem 0 0; line-height: 1.6; color: #55524d; text-wrap: pretty; }
.ev-next a { color: var(--foreground); }
.ev-dates { list-style: none; margin: 1.25rem 0 0; padding: 0; display: grid; gap: 1rem; }
.ev-dates li { display: grid; grid-template-columns: 4.5rem 1fr; gap: 1.25rem; align-items: center; }
.ev-dates time { background: var(--navy); color: #FFF4DC; border-radius: 0.625rem; padding: 0.6rem 0 0.7rem; text-align: center; font-size: 0.85rem; }
.ev-dates b { display: block; font-family: var(--font-serif), Georgia, serif; font-weight: 400; font-size: 2.2rem; line-height: 1; }
.ev-next .ev-dates + p { margin-top: 1.25rem; }
.ev-dates h3 { font-size: 1.5rem; line-height: 1.1; letter-spacing: -0.015em; }
.ev-dates p { margin-top: 0.3rem; line-height: 1.5; }

.ev-past { position: relative; background: var(--navy); color: #FFF4DC; padding: clamp(2.25rem, 3vw, 2.75rem) 0 clamp(3rem, 5vw, 4.5rem); }
.ev-scallop { position: absolute; top: -15px; left: 0; right: 0; height: 16px; background: radial-gradient(circle at 50% 100%, var(--navy) 15.5px, transparent 16px) 0 0 / 32px 16px round; }
.ev-past h2 { font-size: clamp(2rem, 3vw, 2.5rem); margin-bottom: clamp(1.5rem, 2.5vw, 2rem); }
.ev-year { display: grid; grid-template-columns: 1fr 3fr; gap: 1rem 2rem; }
.ev-year + .ev-year { margin-top: clamp(2rem, 3.5vw, 3rem); }
.ev-year h3 { font-size: clamp(2.75rem, 4.5vw, 3.75rem); line-height: 0.8; color: #FFD648; }
.ev-year ul { list-style: none; margin: 0; padding: 0; }
.ev-year li { display: grid; grid-template-columns: 4rem 1fr auto; gap: 0 1rem; align-items: baseline; padding: 0.85rem 0; line-height: 1.4; border-top: 1px solid rgba(255, 244, 220, 0.18); }
.ev-year li:first-child { border-top: none; padding-top: 0; }
.ev-year b { font-weight: 500; font-size: 1.1rem; }
.ev-year time { color: #8FD6EE; }
.ev-year span { opacity: 0.75; }

@media (max-width: 1000px) {
  .ev-year li { grid-template-columns: 3.5rem 1fr; gap: 0.15rem 0; }
  .ev-year span { grid-column: 2; }
}
@media (max-width: 800px) {
  .ev-top, .ev-year { grid-template-columns: 1fr; }
  .ev-year { gap: 1.5rem; }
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

        <div className="ev-wrap ev-top">
          <div>
            <h1>Come see us in person</h1>
            <p className="ev-intro">We set up a booth at craft fairs and pop-ups in California.</p>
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
          <div className="ev-photo">
            <Image src="/booth-waterfront.webp" alt="Two people looking through prints at the Rocket Boogie Co. booth, with the Bay Bridge behind it" fill priority sizes="(max-width: 800px) 100vw, 640px" />
          </div>
        </div>

        {past.length > 0 && (
          <section className="ev-past">
            <div className="ev-scallop" />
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
