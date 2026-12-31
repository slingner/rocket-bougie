import { listCampaigns, listSubscribers } from '@/lib/db/newsletter'
import NewsletterManager from './NewsletterManager'

export const metadata = { title: 'Newsletter | Admin' }

export default async function NewsletterPage() {
  const [subscribers, campaigns] = await Promise.all([listSubscribers(), listCampaigns()])

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '1.75rem',
            fontWeight: 400,
            letterSpacing: '-0.02em',
            margin: 0,
          }}
        >
          Newsletter
        </h1>
      </div>

      <NewsletterManager
        subscribers={subscribers}
        campaigns={campaigns}
      />
    </div>
  )
}
