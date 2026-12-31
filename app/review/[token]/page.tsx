import { notFound } from 'next/navigation'
import Nav from '@/components/Nav'
import { getReviewByToken } from '@/lib/db/reviews'
import ReviewForm from './ReviewForm'

export const metadata = { title: 'Leave a Review | Rocket Boogie Co.' }

export default async function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const review = await getReviewByToken(token)
  if (!review) notFound()

  if (review.token_used) {
    return (
      <>
        <Nav />
        <main style={{ maxWidth: 560, margin: '0 auto', padding: '5rem 1.5rem', textAlign: 'center' }}>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.75rem', fontWeight: 400, margin: '0 0 1rem' }}>
            This link has expired
          </h1>
          <p style={{ opacity: 0.55, lineHeight: 1.7, margin: 0 }}>
            It looks like you&apos;ve already submitted a review using this link. Thank you!
          </p>
        </main>
      </>
    )
  }

  return (
    <>
      <Nav />
      <main style={{ maxWidth: 640, margin: '0 auto', padding: '3rem 1.5rem 6rem' }}>

        {/* Product context */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2.5rem' }}>
          {review.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={review.image_url}
              alt={review.product_title ?? ''}
              style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: '0.625rem', flexShrink: 0, background: 'var(--border)' }}
            />
          )}
          <div>
            <p style={{ margin: '0 0 0.25rem', fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', opacity: 0.4 }}>
              Reviewing
            </p>
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', fontWeight: 400, letterSpacing: '-0.02em', margin: 0 }}>
              {review.product_title ?? 'Your purchase'}
            </h1>
          </div>
        </div>

        <ReviewForm token={token} defaultName={review.customer_name} />
      </main>
    </>
  )
}
