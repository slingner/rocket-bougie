import { Fragment } from 'react'

// The colorful deal strips on the Stickers, Prints, Mini Prints and Greeting Cards pages. Stickers
// has two, one above the packs and one above the single stickers. The pictures show the deal: three
// stickers plus a free one, the five in a pack, two prints of each size, four mini prints, or four
// cards. They're cutouts of real products, saved in public/deals.

const DEALS = {
  stickers: {
    headline: 'Buy any 3 stickers, get one free',
    line: 'Mix and match freely. Discount applied automatically at checkout.',
    images: ['cali-bear', 'moon-rabbit', 'egg-tart', 'dancing-poppy'],
  },
  // Not a discount: packs always cost this, and singles are $4 each
  'sticker-packs': {
    headline: 'Sticker packs, $14 each',
    line: 'Five stickers in every pack, $6 less than buying them one by one.',
    images: ['croissant', 'eclair', 'palmier', 'canele', 'cream-puff'],
  },
  prints: {
    headline: 'Any two 8x10 prints for $36',
    line: 'Or two 11x14 prints for $55. Unframed prints only, applied automatically at checkout.',
    images: ['baked-goods', 'trees', 'kyoto', 'planets'],
  },
  cards: {
    headline: 'Mix & match any 4 cards for $20',
    line: 'Discount applied automatically at checkout, no code needed.',
    images: ['bunny-sunflower-card', 'heart-card', 'dinomite-card', 'corgi-balloons-card'],
  },
  'mini-prints': {
    headline: 'Mix & match any 4 mini prints for $16',
    line: 'Discount applied automatically at checkout, no code needed.',
    images: ['happy-sun', 'happy-hedgehogs', 'white-rabbit', 'happy-moon'],
  },
}

// The stickers are cut along their real die lines, so they sit whole in one evenly spaced
// row inside the strip. The mini prints poke out of the top and are cut off at the
// bottom. clip-path does this because overflow can't hide only one side.
const CSS = `
.deal-banner {
  position: relative; display: flex; align-items: center; justify-content: space-between; gap: 2rem;
  height: 108px; margin-bottom: 2.5rem; padding-left: 2rem; border-radius: 1rem;
  clip-path: inset(-40px 0 0 0 round 1rem);
}
.deal-banner h2 { font-weight: 400; font-size: clamp(1.5rem, 2.7vw, 2.4rem); line-height: 1; letter-spacing: -0.025em; margin: 0 0 0.5rem; text-wrap: balance; }
.deal-banner p { font-size: 0.875rem; line-height: 1.4; margin: 0; text-wrap: balance; }
.deal-stickers { background: #F9B7C4; color: #4A0F1C; }
.deal-mini-prints { background: #FFD648; color: #1D3F8F; }
.deal-prints { background: #8FD6EE; color: #17324A; }
.deal-sticker-packs { background: #CDB4F0; color: #35184F; }
.deal-cards { background: #17806A; color: #FFF4DC; }

.deal-art { position: relative; flex: none; align-self: stretch; width: 560px; }
.deal-art span { position: absolute; transform: rotate(var(--tilt)); transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1); }
.deal-art img { display: block; width: 100%; height: auto; filter: drop-shadow(0 2px 4px rgba(40,20,0,0.22)); animation: dealPop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) backwards; }
.deal-art span:nth-child(2) img { animation-delay: 0.1s; }
.deal-art span:nth-child(3) img { animation-delay: 0.2s; }
.deal-art span:nth-child(4) img { animation-delay: 0.45s; }
.deal-sticker-packs .deal-art span:nth-child(4) img { animation-delay: 0.3s; }
.deal-art span:nth-child(5) img { animation-delay: 0.4s; }
@keyframes dealPop { from { transform: translateY(130%); } }
@media (hover: hover) {
  .deal-art span:hover { transform: rotate(calc(var(--tilt) * -1)) translateY(-6px); }
}

/* Sized to look equal: the round one is narrower */
.deal-stickers { clip-path: none; padding-right: 2rem; }
.deal-stickers .deal-art { display: flex; align-items: center; justify-content: space-between; width: 670px; zoom: 0.78; }
.deal-stickers .deal-art span { position: static; zoom: 1; }
.deal-stickers .deal-art img { animation-name: dealStick; }
@keyframes dealStick { from { transform: scale(0); } }
.deal-cali-bear { width: 156px; --tilt: -4deg; }
.deal-moon-rabbit { width: 122px; --tilt: 4deg; }
.deal-egg-tart { width: 148px; --tilt: -4deg; }
.deal-dancing-poppy { width: 144px; --tilt: 4deg; }
/* Three stickers plus the free one */
.deal-art .deal-plus { width: 34px; font-size: 60px; line-height: 1; text-align: center; transform: none; }

.deal-happy-sun { left: 0; top: -16px; width: 104px; --tilt: -7deg; }
.deal-happy-hedgehogs { left: 118px; top: 6px; width: 172px; --tilt: 4deg; }
.deal-white-rabbit { left: 306px; top: -18px; width: 104px; --tilt: -5deg; }
.deal-happy-moon { left: 426px; top: -14px; width: 104px; --tilt: 7deg; }

/* The five stickers in the French Pastries pack, in one row like the single stickers */
.deal-sticker-packs { clip-path: none; padding-right: 2rem; }
.deal-sticker-packs .deal-art { display: flex; align-items: center; justify-content: space-between; width: 486px; }
.deal-sticker-packs .deal-art span { position: static; zoom: 1; }
.deal-sticker-packs .deal-art img { animation-name: dealStick; }
.deal-croissant { width: 100px; --tilt: -4deg; }
.deal-eclair { width: 70px; --tilt: 4deg; }
.deal-palmier { width: 92px; --tilt: -4deg; }
.deal-canele { width: 77px; --tilt: 4deg; }
.deal-cream-puff { width: 78px; --tilt: -4deg; }

/* An overlapping pair of each size, small then large, tucked below the bottom edge */
.deal-prints { padding-right: 2rem; }
.deal-prints .deal-art { width: 500px; }
.deal-baked-goods { left: 0; bottom: -20px; width: 104px; --tilt: -7deg; }
.deal-trees { left: 86px; bottom: -24px; width: 104px; --tilt: 5deg; }
.deal-kyoto { left: 224px; bottom: -50px; width: 140px; --tilt: -6deg; }
.deal-planets { left: 346px; bottom: -54px; width: 140px; --tilt: 6deg; }

.deal-cards { padding-right: 2rem; }
.deal-cards .deal-art { width: 496px; }
.deal-art span[class$='-card'] { width: 112px; }
.deal-bunny-sunflower-card { left: 0; top: -16px; --tilt: -6deg; }
.deal-heart-card { left: 128px; top: -10px; --tilt: 4deg; }
.deal-dinomite-card { left: 256px; top: -16px; --tilt: -4deg; }
.deal-corgi-balloons-card { left: 384px; top: -10px; --tilt: 6deg; }

/* Tablets: the same pictures, smaller */
@media (max-width: 1000px) {
  .deal-banner { gap: 1rem; padding-left: 1.5rem; }
  .deal-art { width: 392px; }
  .deal-art span { zoom: 0.7; }
  .deal-stickers { padding-right: 1.5rem; }
  .deal-stickers .deal-art { zoom: 0.55; }
  .deal-sticker-packs { padding-right: 1.5rem; }
  .deal-sticker-packs .deal-art { zoom: 0.8; }
  .deal-prints { padding-right: 1.5rem; }
  .deal-prints .deal-art { width: 350px; }
  .deal-cards { padding-right: 1.5rem; }
  .deal-cards .deal-art { width: 348px; }
}
/* Phones: words on top, pictures along the bottom */
@media (max-width: 700px) {
  .deal-banner { display: block; height: 168px; padding: 1.1rem 1.1rem 0; text-align: center; }
  .deal-banner h2 { font-size: 1.45rem; margin-bottom: 0.35rem; }
  .deal-banner p { font-size: 0.78rem; }
  .deal-art { position: absolute; left: 50%; bottom: 0; width: 308px; height: 66px; margin-left: -154px; }
  .deal-art span { zoom: 0.56; }
  .deal-stickers { padding-right: 1.1rem; }
  .deal-stickers .deal-art { zoom: 0.47; height: 150px; margin-left: -335px; }
  .deal-sticker-packs { padding-right: 1.1rem; }
  .deal-sticker-packs .deal-art { zoom: 0.62; height: 125px; margin-left: -243px; }
  .deal-prints { padding-right: 1.1rem; }
  .deal-prints .deal-art { width: 280px; margin-left: -140px; }
  .deal-cards { padding-right: 1.1rem; }
  .deal-cards .deal-art { width: 278px; margin-left: -139px; }
}
@media (max-width: 370px) {
  .deal-banner { padding: 1.1rem 0.5rem 0; }
  .deal-banner h2 { font-size: 1.25rem; }
  .deal-art { width: 258px; margin-left: -129px; }
  .deal-art span { zoom: 0.47; }
  .deal-stickers { padding-right: 0.5rem; }
  .deal-stickers .deal-art { zoom: 0.39; }
  .deal-sticker-packs { padding-right: 0.5rem; }
  .deal-sticker-packs .deal-art { zoom: 0.52; }
  .deal-prints { padding-right: 0.5rem; }
  .deal-prints .deal-art { width: 235px; margin-left: -117px; }
  .deal-cards { padding-right: 0.5rem; }
  .deal-cards .deal-art { width: 234px; margin-left: -117px; }
}
@media (prefers-reduced-motion: reduce) {
  .deal-art img { animation: none; }
  .deal-art span { transition: none; }
}
`

export default function DealBanner({ deal }: { deal: keyof typeof DEALS }) {
  const { headline, line, images } = DEALS[deal]

  return (
    <section className={`deal-banner deal-${deal}`}>
      <style>{CSS}</style>
      <div>
        <h2>{headline}</h2>
        <p>{line}</p>
      </div>
      <div className="deal-art" aria-hidden>
        {images.map((image, i) => (
          <Fragment key={image}>
            {deal === 'stickers' && i === 3 && <span className="deal-plus">+</span>}
            <span className={`deal-${image}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/deals/${image}.webp`} alt="" />
            </span>
          </Fragment>
        ))}
      </div>
    </section>
  )
}
