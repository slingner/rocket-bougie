'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { LocalProduct } from './ListingManager'

/** Products on this site that aren't linked to a marketplace. `draftButton` is the button that creates a draft there. */
export default function UnlinkedProducts({ marketplace, draftButton, products }: {
  marketplace: string
  draftButton: string
  products: LocalProduct[]
}) {
  const [filter, setFilter] = useState('Visible')
  const groups = {
    Visible: products.filter((p) => !p.hidden),
    Hidden: products.filter((p) => p.hidden),
    All: products,
  }

  return (
    <section style={{ marginTop: '3rem' }}>
      <h2 style={{ fontFamily: 'var(--font-serif)', fontWeight: 400, fontSize: '1.2rem', margin: '0 0 0.35rem' }}>
        On your site, not linked to {marketplace}
      </h2>
      <p style={{ fontSize: '0.8rem', opacity: 0.6, margin: '0 0 1rem' }}>
        If a product is already on {marketplace}, link it in the table above and it will leave this list. If it isn&apos;t,
        open it here and use {draftButton} to create a draft.
      </p>

      <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1rem' }}>
        {Object.entries(groups).map(([name, group]) => (
          <button
            key={name}
            onClick={() => setFilter(name)}
            aria-pressed={filter === name}
            style={{
              fontSize: '0.8rem', padding: '0.3rem 0.75rem', borderRadius: 999, cursor: 'pointer', fontFamily: 'inherit',
              border: '1px solid var(--border)',
              background: filter === name ? 'var(--foreground)' : 'transparent',
              color: filter === name ? 'var(--background)' : 'var(--foreground)',
            }}
          >
            {name} ({group.length})
          </button>
        ))}
      </div>

      <ul style={{ listStyle: 'none', margin: 0, padding: 0, fontSize: '0.875rem' }}>
        {groups[filter as keyof typeof groups].map(({ id, title, hidden }) => (
          <li key={id} style={{ borderTop: '1px solid var(--border)' }}>
            <Link
              href={`/admin/products/${id}`}
              prefetch={false}
              style={{ display: 'block', padding: '0.6rem 0', color: 'inherit', textDecoration: 'none' }}
              className="hover:opacity-60"
            >
              {title}
              {hidden && <span style={{ marginLeft: '0.6rem', fontSize: '0.75rem', opacity: 0.55 }}>Hidden</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
