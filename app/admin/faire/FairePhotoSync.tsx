'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { button, list, panel, ProductLink } from '@/components/admin/marketplace/SyncPanel'
import { previewFairePhotos, sendFairePhotos } from './actions'
import type { FairePhotoPreview } from '@/lib/faire-sync'

// Photos take a while, so they're done a few products at a time with the progress shown
const COMPARE_AT_ONCE = 4

interface Props {
  /** Linked products with photos that aren't known to be on Faire. */
  productIds: string[]
  /** How many of those photos there are. */
  unsynced: number
}

export default function FairePhotoSync({ productIds, unsynced }: Props) {
  const router = useRouter()
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<FairePhotoPreview[] | null>(null)

  async function handleCompare() {
    setError('')
    setPreview(null)
    const found: FairePhotoPreview[] = []
    try {
      for (let i = 0; i < productIds.length; i += COMPARE_AT_ONCE) {
        setProgress(`Comparing product ${i + 1} of ${productIds.length}…`)
        const result = await previewFairePhotos(productIds.slice(i, i + COMPARE_AT_ONCE))
        if (!result.ok) throw new Error(result.error)
        found.push(...result.products)
      }
      setPreview(found.filter(p => p.toFaire.length || p.problem))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    }
    setProgress('')
    router.refresh()
  }

  const missing = preview?.filter(p => p.toFaire.length) ?? []
  const total = missing.reduce((sum, p) => sum + p.toFaire.length, 0)

  async function handleSend() {
    setError('')
    // One product failing doesn't stop the rest. It stays in the list with the reason
    const left: FairePhotoPreview[] = preview?.filter(p => !p.toFaire.length) ?? []
    for (const [i, product] of missing.entries()) {
      setProgress(`Sending photos for product ${i + 1} of ${missing.length}…`)
      try {
        const result = await sendFairePhotos(product.id)
        if (!result.ok) left.push({ ...product, problem: result.error })
      } catch (err) {
        left.push({ ...product, problem: err instanceof Error ? err.message : 'Something went wrong' })
      }
    }
    setPreview(left)
    setProgress('')
    router.refresh()
  }

  const busy = !!progress

  return (
    <section style={panel}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem 0.75rem' }}>
        <h2 style={{ fontSize: '0.95rem', fontWeight: 600, margin: 0 }}>Photos</h2>
        <span role="status" style={{ opacity: 0.6 }}>
          {busy ? `${progress} Keep this page open.` : unsynced > 0 && `${unsynced} photo${unsynced === 1 ? '' : 's'} may not be on Faire`}
          {!busy && unsynced === 0 && !preview && 'Every photo is on Faire'}
        </span>
        <button onClick={handleCompare} disabled={busy || !productIds.length} style={{ ...button, marginLeft: 'auto', opacity: productIds.length ? 1 : 0.4 }}>See what would be sent</button>
      </div>
      <p style={{ margin: '0.5rem 0 0', opacity: 0.7 }}>
        Adds photos on this site that a linked Faire product is missing. Photos here never change, and nothing is deleted from Faire.
      </p>
      {error && <p style={{ margin: '0.75rem 0 0', color: '#dc2626' }}>{error}</p>}

      {preview && (
        <div style={{ marginTop: '1rem' }}>
          <p style={{ margin: 0, fontWeight: 500 }}>
            {total > 0 ? `Sending would add ${total} photo${total === 1 ? '' : 's'} to Faire:`
              : preview.length ? 'These need a look:'
              : 'Your Faire products aren’t missing any photos.'}
          </p>
          <ul style={{ ...list, maxHeight: 480 }}>
            {preview.map(p => (
              <li key={p.id}>
                <ProductLink {...p} />
                {p.problem && <span style={{ color: '#dc2626' }}> {p.problem}</span>}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.3rem' }}>
                  {p.toFaire.map(url => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={url} src={url} alt="" width={56} height={56} style={{ objectFit: 'cover', borderRadius: 4, border: '1px solid var(--border)' }} />
                  ))}
                </div>
              </li>
            ))}
          </ul>
          {total > 0 && (
            <button onClick={handleSend} disabled={busy} style={{ ...button, fontWeight: 600 }}>Send these photos to Faire</button>
          )}
        </div>
      )}
    </section>
  )
}
