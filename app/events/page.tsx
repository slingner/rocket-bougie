import InfoPage, { InfoSection } from '@/components/InfoPage'
import { SECTION_COLORS } from '@/lib/wholesale-terms'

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
  { name: 'SJMADE Winter Wonder Market', date: '2026-12-12', city: 'San José' },
  { name: 'SJMADE Holiday Fair', date: '2026-11-27', city: 'Santa Clara' },
  { name: 'Accenture Pop-up Market', date: '2026-02-26', city: 'San Francisco' },
  { name: 'SJMADE Winter Wonder Market', date: '2025-12-13', city: 'San José' },
  { name: 'LinkedIn Asian Maker Market', date: '2025-12-11', city: 'San Francisco' },
  { name: 'SJMADE ILLO Mart', date: '2025-09-27', city: 'San José' },
  { name: 'MAUM Market at the Ferry Building', date: '2025-09-21', city: 'San Francisco' },
  { name: 'Clear the Shelters', date: '2025-08-23', city: 'Santa Clara County' },
  { name: 'SJMADE Summer Fair', date: '2025-07-19', city: 'Santa Clara' },
  { name: 'Fort Mason Night Market', date: '2025-06-27', city: 'San Francisco' },
  { name: 'Creative Communal Sunshine Soiree', date: '2025-06-14', city: 'Berkeley' },
  { name: 'Renegade Craft Los Angeles', date: '2025-04-26', city: 'Los Angeles' },
  { name: 'Andytown Winter Wonderland-ytown', date: '2017-12-09', city: 'San Francisco' },
]

// Dates are written out at midnight UTC so they never shift by a day
const formatDate = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(date).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' })

export default function EventsPage() {
  // Today in California, written like 2026-02-26
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' })
  const sorted = [...EVENTS].sort((a, b) => a.date.localeCompare(b.date))
  const upcoming = sorted.filter(e => e.date >= today)
  const past = sorted.filter(e => e.date < today).reverse()

  return (
    <InfoPage
      title="Come see us in person"
      intro="We set up a booth at craft fairs and pop-ups in California."
      colors={SECTION_COLORS['mini-prints']}
      end={<>Dates can change, so check <a href="https://www.instagram.com/rocketboogieco" target="_blank" rel="noopener noreferrer">our Instagram</a> before you head out.</>}
    >
      <InfoSection heading="Upcoming" colors={SECTION_COLORS.prints}>
        <dl className="info-list">
          {upcoming.map(({ name, date, city, details }) => (
            <div key={date + name}>
              <dt>{name}</dt>
              <dd>
                {formatDate(date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} in {city}
                {details && <><br />{details}</>}
              </dd>
            </div>
          ))}
          {upcoming.length === 0 && (
            <div>
              <dt>We don’t have any dates yet</dt>
              <dd>We’ll add our next event here as soon as it’s set.</dd>
            </div>
          )}
        </dl>
      </InfoSection>

      {past.length > 0 && (
        <InfoSection heading="Past events" colors={SECTION_COLORS.stickers}>
          <ul className="past-events">
            <style>{`
              .past-events { list-style: none; margin: 0; padding: 0; }
              .past-events li { display: flex; justify-content: space-between; gap: 1.5rem; padding: 0.7rem 0; line-height: 1.5; }
              .past-events li + li { border-top: 1px solid var(--border); }
              .past-events li:first-child { padding-top: 0.45rem; }
              .past-events span { flex: none; color: #55524d; }
            `}</style>
            {past.map(({ name, date }) => (
              <li key={date + name}>
                {name}
                <span>{formatDate(date, { month: 'short', year: 'numeric' })}</span>
              </li>
            ))}
          </ul>
        </InfoSection>
      )}
    </InfoPage>
  )
}
