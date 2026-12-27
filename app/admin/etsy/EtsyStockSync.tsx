'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { checkEtsyStock, previewEtsyStock, turnOffEtsyStock, turnOnEtsyStock } from './actions'
import type { StockPreview } from '@/lib/etsy-stock'

const TURN_OFF = 'Stop keeping stock in sync? Etsy orders placed while it\'s off never come off the counts here, and sold out '
  + 'listings that were hidden stay hidden until you turn them back on in Etsy.'

interface Props {
  on: boolean
  lastChecked: number | null
  problems: { id: string; title: string; text: string }[]
  paused: { id: string; title: string }[]
  unmatchedSales: { receipt_id: string; unmatched: string }[]
}

export default function EtsyStockSync({ on, lastChecked, problems, paused, unmatchedSales }: Props) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<StockPreview[] | null>(null)

  function run(action: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setError('')
    startTransition(async () => {
      const result = await action()
      if (!result.ok) setError(result.error)
      else setPreview(null)
    })
  }

  function handlePreview() {
    setError('')
    startTransition(async () => {
      const result = await previewEtsyStock()
      if (result.ok) setPreview(result.listings)
      else setError(result.error)
    })
  }

  return (
    <section style={{ border: '1px solid var(--border)', borderRadius: 6, padding: '1rem', marginBottom: '1.5rem', fontSize: '0.85rem' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem 0.75rem' }}>
        <h2 style={{ fontSize: '0.95rem', fontWeight: 600, margin: 0 }}>Stock sync is {on ? 'on' : 'off'}</h2>
        {on && lastChecked && (
          <span style={{ opacity: 0.6 }} suppressHydrationWarning>
            Last looked for Etsy orders {new Date(lastChecked * 1000).toLocaleString()}
          </span>
        )}
        <span style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem' }}>
          {on ? (
            <>
              <button onClick={() => run(checkEtsyStock)} disabled={isPending} style={button}>
                {isPending ? 'Working…' : 'Check everything now'}
              </button>
              <button
                onClick={() => confirm(TURN_OFF) && run(turnOffEtsyStock)}
                disabled={isPending}
                style={button}
              >
                Turn off
              </button>
            </>
          ) : (
            <button onClick={handlePreview} disabled={isPending} style={button}>
              {isPending && !preview ? 'Comparing counts…' : 'See what would change'}
            </button>
          )}
        </span>
      </div>

      {!on && (
        <p style={{ margin: '0.5rem 0 0', opacity: 0.7 }}>
          When it&apos;s on, the counts on this site replace the ones on every linked Etsy listing, and Etsy sales come off the
          counts here. Framed prints you have in stock are added to listings that don&apos;t offer them, at this site&apos;s prices.
        </p>
      )}
      {error && <p style={{ margin: '0.75rem 0 0', color: '#dc2626' }}>{error}</p>}

      {!on && preview && (
        <div style={{ marginTop: '1rem' }}>
          <p style={{ margin: 0, fontWeight: 500 }}>
            {preview.length ? 'Turning it on would change these on Etsy:' : 'Every linked listing already has the right counts.'}
          </p>
          <ul style={list}>
            {preview.map((p, i) => (
              <li key={i}>
                <strong style={{ fontWeight: 500 }}>{p.title}</strong>
                {p.willHide && ' will be hidden on Etsy because it’s sold out here'}
                {p.problem && <span style={{ color: '#dc2626' }}> can&apos;t be synced. {p.problem}</span>}
                {!p.willHide && p.changes.map(c => (
                  <div key={c.option} style={{ opacity: 0.7 }}>
                    {c.price ? `Adds ${c.option} at $${c.price.toFixed(2)}, ${c.to} in stock` : `${c.option}: ${c.from} → ${c.to}`}
                  </div>
                ))}
              </li>
            ))}
          </ul>
          <button onClick={() => run(turnOnEtsyStock)} disabled={isPending} style={{ ...button, fontWeight: 600 }}>
            {isPending ? 'Updating Etsy…' : 'Turn on stock sync'}
          </button>
        </div>
      )}

      {on && problems.length > 0 && (
        <Group title="These aren’t syncing">
          {problems.map(p => (
            <li key={p.id}><ProductLink {...p} /> <span style={{ color: '#dc2626' }}>{p.text}</span></li>
          ))}
        </Group>
      )}
      {on && unmatchedSales.length > 0 && (
        <Group title="Sold on Etsy, but not taken off any count here. Lower these yourself">
          {unmatchedSales.map(s => <li key={s.receipt_id}>{s.unmatched} (order {s.receipt_id})</li>)}
        </Group>
      )}
      {on && paused.length > 0 && (
        <Group title="Sold out, so hidden on Etsy until there’s stock again">
          {paused.map(p => <li key={p.id}><ProductLink {...p} /></li>)}
        </Group>
      )}
    </section>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginTop: '1rem' }}>
      <p style={{ margin: 0, fontWeight: 500 }}>{title}</p>
      <ul style={list}>{children}</ul>
    </div>
  )
}

function ProductLink({ id, title }: { id: string; title: string }) {
  return <Link href={`/admin/products/${id}`} style={{ color: 'inherit', fontWeight: 500 }}>{title}</Link>
}

const list: React.CSSProperties = {
  margin: '0.5rem 0 0.75rem', paddingLeft: '1.1rem', listStyle: 'disc', display: 'grid', gap: '0.4rem',
  maxHeight: 320, overflowY: 'auto',
}

const button: React.CSSProperties = {
  fontSize: '0.8rem', padding: '0.35rem 0.75rem', border: '1px solid var(--border)', borderRadius: 4,
  background: 'transparent', cursor: 'pointer', fontFamily: 'inherit', color: 'var(--foreground)',
}
