'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createFaireDraft, unlinkFaireProduct } from '@/app/admin/faire/actions'
import { MAX_SHORT_DESCRIPTION } from '@/lib/faire-text'

/** Creates a Faire draft, or shows the link once there is one. Syncing is on the Faire admin page. */
export default function FaireDraftButton({ productId, linked, hasPhotos, suggestedText }: {
  productId: string
  linked: boolean
  hasPhotos: boolean
  /** What the short description starts out as. */
  suggestedText: string
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [text, setText] = useState('')

  function run(action: () => ReturnType<typeof createFaireDraft>) {
    setMessage('')
    startTransition(async () => {
      const result = await action()
      if (result.ok) setShowForm(false)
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
              run(() => unlinkFaireProduct(productId))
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

  function handleToggle() {
    setMessage('')
    if (!showForm) setText(suggestedText)
    setShowForm(!showForm)
  }

  const ready = !isPending && !!text.trim()
  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={handleToggle}
        disabled={!hasPhotos || isPending}
        title={hasPhotos ? undefined : 'Add at least one photo first'}
        style={{
          fontSize: '0.8rem', padding: '0.35rem 0.75rem', border: '1px dashed var(--border)', borderRadius: 4,
          background: 'transparent', cursor: hasPhotos ? 'pointer' : 'not-allowed', opacity: hasPhotos ? 1 : 0.4,
          fontFamily: 'inherit', color: 'var(--foreground)', whiteSpace: 'nowrap',
        }}
      >
        + Create Faire draft
      </button>

      {!showForm && problem}
      {showForm && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 8px)', right: 0, zIndex: 100, width: 320, padding: '1rem',
          display: 'flex', flexDirection: 'column', gap: '0.75rem', background: 'var(--background)',
          border: '1px solid var(--border)', borderRadius: 6, boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
        }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.775rem' }}>
            Short description
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value.replace(/\n/g, ' '))}
              maxLength={MAX_SHORT_DESCRIPTION}
              rows={3}
              autoFocus
              style={{
                fontSize: '0.8rem', padding: '0.4rem 0.5rem', border: '1px solid var(--border)', borderRadius: 4,
                background: 'var(--background)', color: 'var(--foreground)', fontFamily: 'inherit', resize: 'none',
              }}
            />
            <span style={{ opacity: 0.6 }}>{text.length} of {MAX_SHORT_DESCRIPTION} characters</span>
          </label>

          {problem}

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={() => run(() => createFaireDraft(productId, text))}
              disabled={!ready}
              style={{
                fontSize: '0.8rem', padding: '0.4rem 0.875rem', border: '1px solid var(--border)', borderRadius: 4,
                background: 'transparent', cursor: ready ? 'pointer' : 'not-allowed', opacity: ready ? 1 : 0.4,
                fontFamily: 'inherit', color: 'var(--foreground)',
              }}
            >
              {isPending ? 'Creating…' : 'Create Faire draft'}
            </button>
            <button
              onClick={handleToggle}
              disabled={isPending}
              style={{
                fontSize: '0.8rem', padding: '0.4rem 0.5rem', border: 'none', background: 'transparent',
                cursor: 'pointer', opacity: 0.4, fontFamily: 'inherit', color: 'var(--foreground)',
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
