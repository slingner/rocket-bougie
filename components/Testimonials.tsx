import { createAdminClient } from '@/lib/supabase/server'
import TestimonialsGrid, { type Review } from './TestimonialsGrid'

// Flat color, big type and sticker characters, to match the illustrated banners at the top
// of the homepage.
const CSS = `
.testimonials { background: #8FD6EE; color: #17324A; padding: clamp(2rem, 3vw, 2.75rem) 0; overflow: hidden; }
.testimonials-inner { max-width: 1448px; margin: 0 auto; padding: 0 1.5rem; }
.testimonials h2 {
  font-weight: 400; font-size: clamp(2.25rem, 3.6vw, 3rem); line-height: 1; letter-spacing: -0.025em;
  margin: 0; text-align: center; text-wrap: balance;
}
/* The space on top is for the characters */
.testimonials-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.25rem; padding-top: 10.5rem; }
.testimonial { position: relative; display: flex; }
.testimonial-card {
  position: relative; flex: 1; display: flex; flex-direction: column; border-radius: 1.25rem;
  padding: 1.25rem 1.25rem 1.125rem; background: #FFF8E8;
}
.testimonial-stars { font-size: 0.95rem; line-height: 1; letter-spacing: 0.12em; }
.testimonial-card p {
  flex: 1; font-family: var(--font-serif), Georgia, serif; font-size: 1.3rem; line-height: 1.2; letter-spacing: -0.01em;
  margin: 0.75rem 0 1rem; text-wrap: pretty; overflow-wrap: anywhere;
}
.testimonial-name { font-size: 0.875rem; font-weight: 600; }

/* Behind the card, so its top edge hides the rest of the sticker */
.testimonial-character { position: absolute; left: 50%; bottom: 100%; height: auto; }
.character-golden-gate-bridge { width: 12rem; transform: translate(-50%, 14%); }
.character-twin-peaks { width: 14.5rem; transform: translate(-50%, 12%); }
.character-cable-car { width: 14.5rem; transform: translate(-50%, 14%); }
.character-egg-tart { width: 13rem; transform: translate(-50%, 25%); }

.testimonials-more {
  display: block; margin: 1.5rem auto 0; padding: 0 0 0.12em; background: none; border: none; border-bottom: 1.5px solid;
  color: inherit; font: inherit; font-size: 0.95rem; font-weight: 600; cursor: pointer; transition: opacity 0.2s;
}
.testimonials-more:hover { opacity: 0.65; }

/* Phones and tablets swipe through one row */
@media (max-width: 1000px) {
  .testimonials-grid {
    display: flex; gap: 1rem; margin: 0 -1.5rem; padding-left: 1.5rem; padding-right: 1.5rem;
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
