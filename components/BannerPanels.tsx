'use client'

import { useState } from 'react'
import Link from 'next/link'

interface Panel {
  label: string
  handle: string
  image: string
}

// Paintings side by side with one open wide. Clicking a narrow one slides it open; clicking
// the open one goes to its print. The banner's text links reach every print too, so this is
// hidden from keyboards and screen readers.
export default function BannerPanels({ panels }: { panels: Panel[] }) {
  const [open, setOpen] = useState(0)

  return (
    <div className="banner-panels" aria-hidden>
      {panels.map((p, i) => (
        <Link
          key={p.handle}
          href={`/products/${p.handle}`}
          tabIndex={-1}
          className={`banner-panel${i === open ? ' open' : ''}`}
          onClick={e => {
            if (i === open) return
            e.preventDefault()
            setOpen(i)
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.image} alt="" />
          <span className="banner-panel-label">{p.label}<span className="banner-panel-shop"> →</span></span>
          <span className="banner-panel-plus" />
        </Link>
      ))}
    </div>
  )
}
