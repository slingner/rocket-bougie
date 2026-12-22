'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Panel {
  label: string
  handle: string
  image: string
}

// Paintings side by side with one open wide. A narrow one is only a button that slides it
// open; the link to its print is added once it's open. The banner's text links reach every
// print too, so this is hidden from keyboards and screen readers.
export default function BannerPanels({ panels }: { panels: Panel[] }) {
  const [open, setOpen] = useState(0)

  return (
    <div className="banner-panels" aria-hidden>
      {panels.map((p, i) => (
        <div key={p.handle} className={`banner-panel${i === open ? ' open' : ''}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.image} alt="" />
          <span className="banner-panel-label">{p.label}<span className="banner-panel-shop"> →</span></span>
          <span className="banner-panel-plus" />
          {i === open
            ? <Link className="banner-panel-hit" href={`/products/${p.handle}`} tabIndex={-1} />
            : <button type="button" className="banner-panel-hit" tabIndex={-1} onClick={() => setOpen(i)} />}
        </div>
      ))}
    </div>
  )
}
