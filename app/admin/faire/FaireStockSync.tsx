'use client'

import { useState, useTransition } from 'react'
import { button, list, panel, ProductLink } from '@/components/admin/marketplace/SyncPanel'
import { previewFaireStock, sendFaireStock } from './actions'
import type { FaireStockPreview } from '@/lib/faire-sync'

export default function FaireStockSync() {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [preview, setPreview] = useState<FaireStockPreview[] | null>(null)

  function handlePreview() {
    setError('')
    setDone('')
    startTransition(async () => {
      const result = await previewFaireStock()
      if (result.ok) setPreview(result.products)
      else setError(result.error)
    })
  }

  function handleSend() {
    setError('')
    startTransition(async () => {
      const result = await sendFaireStock()
      if (!result.ok) return setError(result.error)
      setPreview(null)
      setDone(`Sent ${result.sent} count${result.sent === 1 ? '' : 's'} to Faire.`)
      if (result.warning) setError(result.warning)
    })
  }

  const changing = preview?.filter(p => p.changes.length) ?? []
  const problems = preview?.filter(p => p.problem) ?? []

  return (
    <section style={panel}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem 0.75rem' }}>
        <h2 style={{ fontSize: '0.95rem', fontWeight: 600, margin: 0 }}>Stock</h2>
        <span role="status" style={{ color: '#166534' }}>{done}</span>
        <button onClick={handlePreview} disabled={isPending} style={{ ...button, marginLeft: 'auto' }}>
          {isPending && !preview ? 'Comparing counts…' : 'See what would change'}
        </button>
      </div>
      <p style={{ margin: '0.5rem 0 0', opacity: 0.7 }}>
        Sends the counts on this site to every linked Faire product. It only happens when you press the button, and Faire orders
        don&apos;t come off the counts here, so lower those yourself when you ship one.
      </p>
      {error && <p style={{ margin: '0.75rem 0 0', color: '#dc2626' }}>{error}</p>}

      {preview && (
        <div style={{ marginTop: '1rem' }}>
          <p style={{ margin: 0, fontWeight: 500 }}>
            {changing.length ? 'Sending would change these on Faire:' : 'Every count that could be compared already matches.'}
          </p>
          {changing.length > 0 && (
            <>
              <ul style={list}>
                {changing.map(p => (
                  <li key={p.id}>
                    <ProductLink {...p} />
                    {p.changes.map(c => (
                      <div key={c.variantId} style={{ opacity: 0.7 }}>{c.option}: {c.from ?? 'not counted'} → {c.to}</div>
                    ))}
                  </li>
                ))}
              </ul>
              <button onClick={handleSend} disabled={isPending} style={{ ...button, fontWeight: 600 }}>
                {isPending ? 'Working…' : 'Send these counts to Faire'}
              </button>
            </>
          )}
          {problems.length > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <p style={{ margin: 0, fontWeight: 500 }}>These need a look:</p>
              <ul style={list}>
                {problems.map(p => (
                  <li key={p.id}><ProductLink {...p} /> <span style={{ color: '#dc2626' }}>{p.problem}</span></li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
