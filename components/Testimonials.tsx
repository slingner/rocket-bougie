import { createAdminClient } from '@/lib/supabase/server'
import TestimonialsGrid, { type Review } from './TestimonialsGrid'

// Flat color, big type and sticker characters, to match the illustrated banners at the top
// of the homepage.
const CSS = `
.testimonials { background: #8FD6EE; color: #17324A; padding: clamp(3rem, 6vw, 6rem) 0; overflow: hidden; }
.testimonials-inner { max-width: 1448px; margin: 0 auto; padding: 0 1.5rem; }
.testimonials h2 {
  font-weight: 400; font-size: clamp(3.25rem, 7.6vw, 7rem); line-height: 0.92; letter-spacing: -0.03em;
  margin: 0; text-align: center; text-wrap: balance;
}
/* The space on top is for the characters */
.testimonials-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.25rem; padding-top: clamp(11rem, 15vw, 14rem); }
.testimonial { position: relative; display: flex; }
.testimonial-card {
  position: relative; flex: 1; display: flex; flex-direction: column; border-radius: 1.25rem;
  padding: 1.75rem 1.5rem 1.5rem; background: #FFD648;
}
.testimonial:nth-child(4n+2) .testimonial-card { background: #FFF4DC; }
.testimonial:nth-child(4n+3) .testimonial-card { background: #F9B7C4; }
.testimonial:nth-child(4n) .testimonial-card { background: #17806A; color: #FFF4DC; }
.testimonial-stars { font-size: 1.05rem; line-height: 1; letter-spacing: 0.12em; }
.testimonial-card p {
  flex: 1; font-family: var(--font-serif), Georgia, serif; font-size: 1.5rem; line-height: 1.2; letter-spacing: -0.01em;
  margin: 1rem 0 1.5rem; text-wrap: pretty; overflow-wrap: anywhere;
}
.testimonial-name { font-size: 0.875rem; font-weight: 600; }

/* Behind the card, so its top edge hides the rest of the sticker */
.testimonial-character { position: absolute; left: 50%; bottom: 100%; height: auto; }
.character-ice-cream-bear { width: 10.5rem; transform: translate(-50%, 39%); }
.character-dancing-poppy { width: 13.5rem; transform: translate(-50%, 24%); }
.character-giraffe { width: 11rem; transform: translate(-50%, 34%); }
.character-egg-tart { width: 13rem; transform: translate(-50%, 25%); }

.testimonials-more {
  display: block; margin: 2.5rem auto 0; padding: 0 0 0.12em; background: none; border: none; border-bottom: 1.5px solid;
  color: inherit; font: inherit; font-size: 1.05rem; font-weight: 600; cursor: pointer; transition: opacity 0.2s;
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
