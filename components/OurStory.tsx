import Link from 'next/link'

// The sun is from the Happy Sun print. Its picture has the same coral behind it as the section.
const CSS = `
.our-story { background: #FF7F6B; color: #0A2F72; overflow: hidden; }
.our-story-inner { max-width: 1600px; margin: 0 auto; display: grid; grid-template-columns: 1fr 1fr; align-items: center; }
.our-story-text { padding: clamp(3rem, 6vw, 6rem) 0 clamp(3rem, 6vw, 6rem) clamp(1.5rem, 6vw, 6rem); }
.our-story h2 {
  font-weight: 400; font-size: clamp(2.5rem, 4.6vw, 4.75rem); line-height: 0.98; letter-spacing: -0.03em; margin: 0; text-wrap: balance;
}
.our-story p { font-size: clamp(1rem, 1.3vw, 1.2rem); line-height: 1.5; margin: 1.5rem 0 1.75rem; max-width: 34em; text-wrap: pretty; }
.our-story a {
  color: inherit; text-decoration: none; font-weight: 600; font-size: clamp(1rem, 1.2vw, 1.125rem);
  border-bottom: 1.5px solid; padding-bottom: 0.12em; transition: opacity 0.2s;
}
.our-story a:hover { opacity: 0.65; }
.our-story img { display: block; width: 100%; height: auto; }
@media (max-width: 700px) {
  .our-story-inner { grid-template-columns: 1fr; }
  .our-story img { order: -1; margin-top: 1rem; }
  .our-story-text { padding: 1rem 1.5rem 3.5rem; }
}
`

export default function OurStory() {
  return (
    <section className="our-story">
      <style>{CSS}</style>
      <div className="our-story-inner">
        <div className="our-story-text">
          <h2>We believe the little things can turn an ordinary day into something that makes you smile.</h2>
          <p>As a husband-and-wife team, we design and illustrate together, passing sketches across the dining table, and then bringing it all to life in our studio with watercolor and gouache paint.</p>
          <Link href="/about">Meet the makers →</Link>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/homepage/happy-sun.webp" alt="" width={1410} height={1040} loading="lazy" />
      </div>
    </section>
  )
}
