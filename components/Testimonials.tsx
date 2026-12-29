import { createAdminClient } from '@/lib/supabase/server'
import TestimonialsGrid, { type Review } from './TestimonialsGrid'

// Small speech bubbles on the plain page background, with the same heading size as the
// other homepage sections.
const CSS = `
.testimonials { padding: clamp(2rem, 4vw, 3rem) 0; overflow: hidden; }
.testimonials-inner { max-width: 1448px; margin: 0 auto; padding: 0 1.5rem; }
.testimonials h2 { font-weight: 400; font-size: clamp(1.5rem, 3vw, 2rem); letter-spacing: -0.02em; margin: 0 0 1.25rem; }
.testimonials-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.5rem 1.25rem; }
.testimonial { display: flex; flex-direction: column; }
.testimonial-bubble {
  position: relative; flex: 1; margin: 0; padding: 1rem 1.25rem 1.125rem; border-radius: 1.25rem;
  background: #CDEBF5; color: #17324A;
  font-family: var(--font-serif), Georgia, serif; font-size: 1.2rem; line-height: 1.25; letter-spacing: -0.01em;
  text-wrap: pretty; overflow-wrap: anywhere;
}
.testimonial:nth-child(4n+2) .testimonial-bubble { background: #FBE3A6; }
.testimonial:nth-child(4n+3) .testimonial-bubble { background: #FFD3C7; }
.testimonial:nth-child(4n+4) .testimonial-bubble { background: #D5E6C3; }
/* The bubble's tail, pointing down at the name */
.testimonial-bubble::after {
  content: ''; position: absolute; top: calc(100% - 1px); left: 1.5rem; width: 1.125rem; height: 0.875rem;
  background: inherit; clip-path: polygon(0 0, 100% 0, 0 100%);
}
.testimonial-byline { display: flex; align-items: center; flex-wrap: wrap; gap: 0.125rem 0.5rem; margin: 1.125rem 0 0 1.5rem; font-size: 0.875rem; }
.testimonial-name { font-weight: 600; }
.testimonial-stars { color: var(--accent); letter-spacing: 0.08em; }

.testimonials-more {
  display: block; margin: 1.5rem auto 0; padding: 0; background: none; border: none;
  color: inherit; font: inherit; font-size: 0.875rem; font-weight: 500; opacity: 0.6; cursor: pointer; transition: opacity 0.15s;
}
.testimonials-more:hover { opacity: 1; }

/* Phones and tablets swipe through one row */
@media (max-width: 1000px) {
  .testimonials-grid {
    display: flex; gap: 1rem; margin: 0 -1.5rem; padding: 0 1.5rem;
    overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding: 0 1.5rem; scrollbar-width: none;
  }
  .testimonials-grid::-webkit-scrollbar { display: none; }
  .testimonial { flex: 0 0 min(76vw, 300px); scroll-snap-align: start; }
}
`

export default async function Testimonials() {
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('reviews')
    .select('id, customer_name, rating, body')
    .eq('status', 'approved')
    .not('body', 'is', null)
    .neq('body', '')
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)

  const reviews = (data ?? []) as Review[]
  if (reviews.length === 0) return null

  return (
    <section className="testimonials">
      <style>{CSS}</style>
      <div className="testimonials-inner">
        <h2>What people are saying</h2>
        <TestimonialsGrid reviews={reviews} />
      </div>
    </section>
  )
}
