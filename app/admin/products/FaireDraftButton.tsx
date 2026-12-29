'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createFaireDraft, unlinkFaireProduct } from '@/app/admin/faire/actions'

/** Creates a Faire draft, or shows the link once there is one. Syncing is on the Faire admin page. */
export default function FaireDraftButton({ productId, linked, hasPhotos }: {
  productId: string
  linked: boolean
  hasPhotos: boolean
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState('')

  function run(action: typeof createFaireDraft) {
    setMessage('')
    startTransition(async () => {
      const result = await action(productId)
      setMessage(result.ok ? result.warning ?? '' : result.error)
      router.refresh()
    })
  }

  const problem = message && <span style={{ fontSize: '0.75rem', color: '#dc2626', maxWidth: 280 }}>{message}</span>

  if (linked) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
        {problem}
        <Link
          href="/admin/faire"
          style={{ fontSize: '0.8rem', opacity: 0.5, textDecoration: 'none', color: 'inherit', whiteSpace: 'nowrap' }}
          className="hover:opacity-100"
        >
          On Faire →
        </Link>
        <button
          onClick={() => {
            if (confirm('Unlink this product from Faire? This only removes the link here. It won\'t delete the product on Faire.')) {
              run(unlinkFaireProduct)
            }
          }}
          disabled={isPending}
          title="Unlink from Faire"
          style={{ fontSize: '0.7rem', opacity: 0.3, background: 'none', border: 'none', cursor: 'pointer', padding: '0 0.1rem', color: 'inherit' }}
          className="hover:opacity-80"
        >
          ×
        </button>
      </div>
    )
  }

  const ready = hasPhotos && !isPending
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      {problem}
      <button
        onClick={() => run(createFaireDraft)}
        disabled={!ready}
        title={hasPhotos ? undefined : 'Add at least one photo first'}
        style={{
          fontSize: '0.8rem', padding: '0.35rem 0.75rem', border: '1px dashed var(--border)', borderRadius: 4,
          background: 'transparent', cursor: ready ? 'pointer' : 'not-allowed', opacity: ready ? 1 : 0.4,
          fontFamily: 'inherit', color: 'var(--foreground)', whiteSpace: 'nowrap',
        }}
      >
        {isPending ? 'Creating…' : '+ Create Faire draft'}
      </button>
    </div>
  )
}
