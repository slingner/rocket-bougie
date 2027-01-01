import Image from 'next/image'
import { SECTION_COLORS } from '@/lib/wholesale-terms'

// The sign-in email (emails/sign-in-link.ts) has the same card and stamp
const CSS = `
.letter { max-width: 808px; margin: 0 auto; padding: clamp(1rem, 5vw, 4rem) 1.5rem clamp(3.5rem, 8vw, 6rem); }
.letter-card { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 1.5rem clamp(1.5rem, 5vw, 3.5rem); border-radius: 1rem; padding: clamp(1.5rem, 5vw, 3rem); }
.letter h1 { font-weight: 400; font-size: clamp(2.5rem, 6vw, 4rem); line-height: 1; letter-spacing: -0.03em; margin: 0; align-self: end; text-wrap: balance; }
.letter-stamp { grid-row: span 2; width: 240px; height: auto; }
.letter-words { align-self: start; font-size: 1.0625rem; line-height: 1.6; }
.letter-words p { margin: 0; text-wrap: pretty; overflow-wrap: anywhere; }
.letter-button { display: inline-block; margin-top: 1.5rem; padding: 0.85rem 2rem; border-radius: 0.625rem; border: 1.5px solid var(--accent-border); background: var(--accent); color: var(--foreground); font: 600 1rem var(--font-sans); text-decoration: none; cursor: pointer; }
.letter-button:disabled { opacity: 0.7; cursor: default; }
@media (max-width: 640px) {
  .letter { padding-inline: 1rem; }
  .letter-card { align-items: start; }
  .letter h1 { align-self: center; }
  .letter-stamp { grid-row: auto; width: 128px; }
  .letter-words { grid-column: 1 / -1; }
}
`

/** A message on a sky blue card with a stamp, for the pages around an emailed sign-in link. */
export default function LetterCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="letter">
      <style>{CSS}</style>
      <div className="letter-card" style={SECTION_COLORS.prints}>
        <h1>{title}</h1>
        <Image className="letter-stamp" src="/stamp.png" alt="" width={513} height={550} priority unoptimized />
        <div className="letter-words">{children}</div>
      </div>
    </main>
  )
}
