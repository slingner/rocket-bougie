'use client'

import { useState, useTransition, useRef, useEffect, useMemo } from 'react'
import Link from 'next/link'

export type LocalProduct = { id: string; title: string; hidden: boolean | null }
export type ListingRow = {
  id: string
  title: string
  /** Null when there's no public page to open, like a draft. */
  url: string | null
  price: string | null
  thumb: string | null
  /** A short status shown under the title, such as "Draft". */
  note?: string
}

/** The parts of a listing that can be copied between this site and a marketplace. */
export type SyncField = 'title' | 'description' | 'prices'

type Result = { ok: true; warning?: string } | { ok: false; error: string }

/** What differs between the marketplaces that share this table. */
export interface Marketplace {
  name: string
  color: string
  /** The heading over the price each listing shows. */
  priceLabel: string
  /** Which prices the copy buttons change. */
  pricesLabel: string
  /** Shown before linking, for anything that starts happening once a product is linked. */
  linkEffects: string[]
  importListing: (listingId: string) => Promise<Result>
  linkProduct: (productId: string, listingId: string) => Promise<Result>
  push: (productId: string, fields: SyncField[]) => Promise<Result>
  pull: (productId: string, fields: SyncField[]) => Promise<Result>
}

interface Props {
  marketplace: Marketplace
  listings: ListingRow[]
  linkedMap: Record<string, LocalProduct>
  unlinkedProducts: LocalProduct[]
}

const SYNC_FIELDS: SyncField[] = ['title', 'description', 'prices']

function guessMatch(listingTitle: string, products: LocalProduct[]): LocalProduct | null {
  const normalize = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter((word) => word.length > 2)
  const listingWords = normalize(listingTitle)
  let best: LocalProduct | null = null
  let bestScore = 0
  for (const p of products) {
    const pWords = normalize(p.title)
    // A word matches if either starts with the other, which covers plurals
    const matches = listingWords.filter((ew) =>
      pWords.some((pw) => pw.startsWith(ew) || ew.startsWith(pw))
    ).length
    const score = matches / Math.max(listingWords.length, pWords.length)
    if (score > bestScore) { bestScore = score; best = p }
  }
  return bestScore >= 0.2 ? best : null
}

export default function ListingManager({ marketplace, listings, linkedMap, unlinkedProducts }: Props) {
  const [syncFields, setSyncFields] = useState<SyncField[]>(['description'])

  if (listings.length === 0) {
    return <p style={{ opacity: 0.5, fontSize: '0.9rem' }}>No {marketplace.name} listings found.</p>
  }

  const labels: Record<SyncField, string> = { title: 'Title', description: 'Description', prices: marketplace.pricesLabel }

  function toggle(field: SyncField) {
    setSyncFields((current) => SYNC_FIELDS
      .filter((f) => (f === field ? !current.includes(f) : current.includes(f))))
  }

  return (
    <>
      <fieldset style={{
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem 1.25rem', fontSize: '0.85rem',
        margin: '0 0 1.25rem', padding: '0.75rem 1rem', border: '1px solid var(--border)', borderRadius: 6,
      }}>
        <legend style={{ fontSize: '0.75rem', opacity: 0.6, padding: '0 0.35rem' }}>What the copy buttons change</legend>
        {SYNC_FIELDS.map((field) => (
          <label key={field} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={syncFields.includes(field)} onChange={() => toggle(field)} />
            {labels[field]}
          </label>
        ))}
      </fieldset>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
            <th style={thStyle(56)}></th>
            <th style={thStyle()}>{marketplace.name} listing</th>
            <th style={thStyle(70)}>{marketplace.priceLabel}</th>
            <th style={thStyle()}>Your site</th>
            <th style={thStyle(220)}>Sync</th>
          </tr>
        </thead>
        <tbody>
          {listings.map((listing) => (
            <ListingTableRow
              key={listing.id}
              marketplace={marketplace}
              listing={listing}
              syncFields={syncFields}
              linkedProduct={linkedMap[listing.id] ?? null}
              unlinkedProducts={unlinkedProducts}
            />
          ))}
        </tbody>
      </table>
    </>
  )
}

function ListingTableRow({
  marketplace,
  listing,
  syncFields,
  linkedProduct,
  unlinkedProducts,
}: {
  marketplace: Marketplace
  listing: ListingRow
  syncFields: SyncField[]
  linkedProduct: LocalProduct | null
  unlinkedProducts: LocalProduct[]
}) {
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState<'ok' | 'error'>('ok')
  const [showLink, setShowLink] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<LocalProduct | null>(null)
  const [justLinked, setJustLinked] = useState<LocalProduct | null>(null)
  const { name, color, linkEffects } = marketplace
  const localLinked = linkedProduct ?? justLinked

  const suggested = showLink ? guessMatch(listing.title, unlinkedProducts) : null

  function show(msg: string, type: 'ok' | 'error') {
    setMessage(msg); setMessageType(type)
    // Problems stay on screen until the next action
    if (type === 'ok') setTimeout(() => setMessage((current) => (current === msg ? '' : current)), 4000)
  }

  function run(action: () => Promise<Result>, success: string) {
    startTransition(async () => {
      const r = await action()
      if (!r.ok) show(r.error, 'error')
      else if (r.warning) show(r.warning, 'error')
      else show(success, 'ok')
    })
  }

  function handleImport() {
    run(() => marketplace.importListing(listing.id), 'Imported as a hidden product')
  }

  const chosen = syncFields.join(', ').replace(/, (\w+)$/, ' and $1')

  function handlePush() {
    if (!localLinked) return
    if (!confirm(`Replace the ${chosen} on ${name} with what's on this site for "${localLinked.title}"?`)) return
    run(() => marketplace.push(localLinked.id, syncFields), `Updated the ${chosen} on ${name}`)
  }

  function handlePull() {
    if (!localLinked) return
    if (!confirm(`Replace the ${chosen} of "${localLinked.title}" on this site with what's on ${name}?`)) return
    run(() => marketplace.pull(localLinked.id, syncFields), `Updated the ${chosen} on this site`)
  }

  function handleLink(product: LocalProduct) {
    if (linkEffects.length && !confirm(`Link to "${product.title}"? ${linkEffects.join(' ')}`)) return
    startTransition(async () => {
      const r = await marketplace.linkProduct(product.id, listing.id)
      if (r.ok) {
        setJustLinked(product); setShowLink(false)
        show('Linked', 'ok')
      } else {
        show(r.error, 'error')
      }
    })
  }

  return (
    <tr style={{ borderBottom: '1px solid var(--border)', opacity: isPending ? 0.5 : 1, transition: 'opacity 0.15s' }}>

      {/* Thumbnail */}
      <td style={{ padding: '0.75rem 0.75rem 0.75rem 0' }}>
        {listing.thumb
          ? <img src={listing.thumb} alt="" loading="lazy" width={40} height={40} style={{ objectFit: 'cover', borderRadius: 4, display: 'block' }} /> // eslint-disable-line @next/next/no-img-element
          : <div style={{ width: 40, height: 40, background: 'var(--muted)', borderRadius: 4 }} />}
      </td>

      {/* Listing on the marketplace */}
      <td style={{ padding: '0.75rem 1rem 0.75rem 0', verticalAlign: 'top' }}>
        {listing.url ? (
          <a href={listing.url} target="_blank" rel="noopener noreferrer"
            style={{ color: 'inherit', fontWeight: 500, textDecoration: 'none', lineHeight: 1.3 }}
            className="hover:underline">
            {listing.title}
          </a>
        ) : (
          <span style={{ fontWeight: 500, lineHeight: 1.3 }}>{listing.title}</span>
        )}
        <div style={{ fontSize: '0.7rem', opacity: 0.35, marginTop: 3 }}>{listing.note && `${listing.note} · `}ID {listing.id}</div>
      </td>

      {/* Price */}
      <td style={{ padding: '0.75rem 1rem 0.75rem 0', verticalAlign: 'top', whiteSpace: 'nowrap' }}>
        {listing.price ? `$${listing.price}` : '—'}
      </td>

      {/* Your site — linked product name, or link/import controls */}
      <td style={{ padding: '0.75rem 1rem 0.75rem 0', verticalAlign: 'top' }}>
        {localLinked ? (
          <Link href={`/admin/products/${localLinked.id}`}
            style={{ color: 'inherit', textDecoration: 'none', fontWeight: 500 }}
            className="hover:underline">
            {localLinked.title}
          </Link>
        ) : showLink ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            {suggested && !selectedProduct && (
              <div style={{
                fontSize: '0.75rem', padding: '0.35rem 0.5rem',
                background: 'rgba(22,101,52,0.06)', border: '1px solid rgba(22,101,52,0.18)',
                borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem',
              }}>
                <span style={{ opacity: 0.8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>
                  {suggested.title}{suggested.hidden && ' (hidden)'}
                </span>
                <div style={{ display: 'flex', gap: '0.2rem', flexShrink: 0 }}>
                  <button onClick={() => handleLink(suggested)} disabled={isPending}
                    style={{ ...ghostBtn, color: '#166534', borderColor: 'rgba(22,101,52,0.3)' }}>
                    Link
                  </button>
                  <button onClick={() => setSelectedProduct({ id: '__search__', title: '', hidden: null })}
                    style={{ ...ghostBtn, opacity: 0.45, border: 'none' }}>
                    Other
                  </button>
                </div>
              </div>
            )}
            {(!suggested || selectedProduct?.id === '__search__') && (
              <ProductAutocomplete products={unlinkedProducts} onSelect={handleLink} disabled={isPending} />
            )}
            <button onClick={() => { setShowLink(false); setSelectedProduct(null) }}
              style={{ ...ghostBtn, border: 'none', opacity: 0.35, padding: '0.1rem 0', fontSize: '0.7rem' }}>
              Cancel
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            <button onClick={() => { setShowLink(true); setSelectedProduct(null) }}
              disabled={isPending}
              style={{ ...ghostBtn, border: '1px dashed var(--border)' }}>
              Link to existing product
            </button>
          </div>
        )}
      </td>

      {/* Sync actions */}
      <td style={{ padding: '0.75rem 0 0.75rem 0', verticalAlign: 'top' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          {message && (
            <span style={{ fontSize: '0.73rem', color: messageType === 'error' ? '#dc2626' : '#166534' }}>
              {message}
            </span>
          )}

          {localLinked ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              <button onClick={handlePull} disabled={isPending || !chosen} style={{ ...syncBtn, opacity: chosen ? 1 : 0.4 }}>
                <span style={syncLabel(color)}>{name}</span>
                <span style={syncArrow}>→</span>
                <span style={syncLabel()}>this site</span>
              </button>
              <button onClick={handlePush} disabled={isPending || !chosen} style={{ ...syncBtn, opacity: chosen ? 1 : 0.4 }}>
                <span style={syncLabel()}>this site</span>
                <span style={syncArrow}>→</span>
                <span style={syncLabel(color)}>{name}</span>
              </button>
            </div>
          ) : !showLink ? (
            <button onClick={handleImport} disabled={isPending} style={importBtn}>
              {isPending ? 'Importing…' : 'Import as new product'}
            </button>
          ) : null}
        </div>
      </td>
    </tr>
  )
}

function ProductAutocomplete({ products, onSelect, disabled }: {
  products: LocalProduct[]
  onSelect: (p: LocalProduct) => void
  disabled: boolean
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(true)
  const ref = useRef<HTMLDivElement>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q
      ? products.filter((p) => p.title.toLowerCase().includes(q)).slice(0, 8)
      : products.slice(0, 8)
  }, [query, products])

  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    return () => document.removeEventListener('mousedown', onOutside)
  }, [])

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <input
        type="text" value={query} autoFocus disabled={disabled}
        onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        placeholder="Search your products…"
        style={{
          width: '100%', fontSize: '0.775rem', padding: '0.3rem 0.5rem',
          border: '1px solid var(--border)', borderRadius: 4,
          background: 'var(--background)', color: 'var(--foreground)',
          outline: 'none', boxSizing: 'border-box',
        }}
      />
      {open && filtered.length > 0 && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, right: 0,
          background: 'var(--background)', border: '1px solid var(--border)',
          borderRadius: 4, boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          zIndex: 50, maxHeight: 200, overflowY: 'auto',
        }}>
          {filtered.map((p) => (
            <button key={p.id}
              onMouseDown={(e) => { e.preventDefault(); onSelect(p); setOpen(false) }}
              style={{
                display: 'block', width: '100%', textAlign: 'left',
                padding: '0.4rem 0.6rem', fontSize: '0.775rem',
                background: 'transparent', border: 'none',
                cursor: 'pointer', color: 'var(--foreground)', fontFamily: 'inherit',
              }}
              className="hover:bg-[var(--muted)]">
              {p.title}{p.hidden && ' (hidden)'}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// — Styles —

function thStyle(width?: number): React.CSSProperties {
  return {
    padding: '0.5rem 1rem 0.5rem 0',
    fontWeight: 500, fontSize: '0.75rem',
    opacity: 0.45, textTransform: 'uppercase', letterSpacing: '0.06em',
    ...(width ? { width } : {}),
  }
}

const ghostBtn: React.CSSProperties = {
  fontSize: '0.75rem', padding: '0.25rem 0.5rem',
  border: '1px solid var(--border)', borderRadius: 4,
  background: 'transparent', cursor: 'pointer',
  fontFamily: 'inherit', color: 'var(--foreground)', whiteSpace: 'nowrap',
}

const importBtn: React.CSSProperties = {
  fontSize: '0.775rem', padding: '0.3rem 0.625rem',
  border: '1px solid var(--border)', borderRadius: 4,
  background: 'transparent', cursor: 'pointer',
  fontFamily: 'inherit', color: 'var(--foreground)', whiteSpace: 'nowrap',
}

const syncBtn: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: '0.3rem',
  padding: '0.3rem 0.6rem', border: '1px solid var(--border)',
  borderRadius: 4, background: 'transparent',
  cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap',
  fontSize: '0.75rem', textAlign: 'left', width: '100%',
}

const syncArrow: React.CSSProperties = {
  opacity: 0.4, fontSize: '0.8rem', flexShrink: 0,
}

function syncLabel(color = 'var(--foreground)'): React.CSSProperties {
  return {
    fontWeight: 600,
    color,
    fontSize: '0.72rem',
    letterSpacing: '0.02em',
  }
}
