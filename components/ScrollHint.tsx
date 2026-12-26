'use client'

import { useEffect, useRef, useState } from 'react'

// Tells visitors there's more under the banner. It only shows while the banner fills the
// screen, and goes away once they scroll. Sits right after the banner, before #collections.
const CSS = `
.scroll-hint {
  position: fixed; z-index: 20; left: 50%; bottom: 1.25rem; transform: translateX(-50%);
  display: flex; align-items: center; gap: 0.5rem; padding: 0.7rem 1.15rem; border-radius: 100px;
  background: var(--background); color: var(--foreground); box-shadow: 0 2px 12px rgba(40, 20, 0, 0.22);
  font-size: 0.9rem; font-weight: 600; white-space: nowrap; text-decoration: none;
  opacity: 0; visibility: hidden; transition: opacity 0.3s, visibility 0.3s;
}
.scroll-hint.visible { opacity: 1; visibility: visible; }
.scroll-hint svg { width: 1rem; height: 1rem; animation: scrollHint 1.8s ease-in-out infinite; }
@keyframes scrollHint { 50% { transform: translateY(4px); } }
/* The Mother's Day banner has its words at the bottom in the middle */
.pb-mom ~ .scroll-hint { left: auto; right: 1.5rem; transform: none; }
/* On phones the banner's words run along the bottom left, so it's only an arrow on the right */
@media (max-width: 700px) {
  .scroll-hint { left: auto; right: 1.25rem; transform: none; width: 46px; height: 46px; padding: 0; justify-content: center; }
  .scroll-hint span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .scroll-hint svg { width: 1.2rem; height: 1.2rem; }
}
@media (prefers-reduced-motion: reduce) { .scroll-hint svg { animation: none; } }
`

export default function ScrollHint() {
  const marker = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    function update() {
      const bannerBottom = marker.current!.getBoundingClientRect().top
      // Under 100px showing isn't enough to see the collections heading
      setVisible(window.scrollY < 40 && bannerBottom > window.innerHeight - 100)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  function scrollDown(e: React.MouseEvent) {
    e.preventDefault()
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById('collections')?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' })
  }

  return (
    <>
      <style>{CSS}</style>
      <div ref={marker} />
      <a href="#collections" className={`scroll-hint${visible ? ' visible' : ''}`} onClick={scrollDown}>
        <span>Shop by collection</span>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M8 2.5v11M3.5 9 8 13.5 12.5 9" />
        </svg>
      </a>
    </>
  )
}
