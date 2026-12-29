'use client'

import { useState, useEffect } from 'react'

export type Review = {
  id: string
  customer_name: string
  rating: number
  body: string
}

const INITIAL_COUNT = 4

export default function TestimonialsGrid({ reviews }: { reviews: Review[] }) {
  const [expanded, setExpanded] = useState(false)
  const [shuffled, setShuffled] = useState(reviews)

  // Shuffled after the page loads, because the page itself is a cached copy
  useEffect(() => {
    setShuffled([...reviews].sort(() => Math.random() - 0.5))
  }, [reviews])

  const visible = expanded ? shuffled : shuffled.slice(0, INITIAL_COUNT)

  return (
    <>
      <div className="testimonials-grid">
        {visible.map((review, i) => (
          // Keyed by place, so shuffling only changes the words. Moving the cards themselves makes
          // phones scroll along with them.
          <article key={i} className="testimonial">
            <p className="testimonial-bubble">{review.body}</p>
            <div className="testimonial-byline">
              <span className="testimonial-name">{review.customer_name}</span>
              <span role="img" aria-label={`${review.rating} out of 5 stars`} className="testimonial-stars">
                {'★'.repeat(review.rating)}
              </span>
            </div>
          </article>
        ))}
      </div>

      {reviews.length > INITIAL_COUNT && (
        <button type="button" className="testimonials-more" aria-expanded={expanded} onClick={() => setExpanded(e => !e)}>
          {expanded ? 'Show fewer reviews' : `See all ${reviews.length} reviews`}
        </button>
      )}
    </>
  )
}
