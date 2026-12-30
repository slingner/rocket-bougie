'use client'

import { useState, useTransition } from 'react'
import { button, Group, panel, ProductLink } from '@/components/admin/marketplace/SyncPanel'
import { unlinkFaireProduct } from './actions'

/** Products linked to something that isn't on Faire anymore. */
export default function MissingFromFaire({ products }: { products: { id: string; title: string }[] }) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState('')
  if (!products.length) return null

  function handleUnlink(id: string) {
    setError('')
    startTransition(async () => {
      const result = await unlinkFaireProduct(id)
      if (!result.ok) setError(result.error)
      else if (result.warning) setError(result.warning)
    })
  }

  return (
    <section style={{ ...panel, paddingTop: 0 }}>
      <Group title="Linked here, but no longer on Faire">
        {products.map(p => (
          <li key={p.id}>
            <ProductLink {...p} />{' '}
            <button onClick={() => handleUnlink(p.id)} disabled={isPending} style={{ ...button, padding: '0.15rem 0.5rem', marginLeft: '0.4rem' }}>
              Unlink
            </button>
          </li>
        ))}
      </Group>
      {error && <p style={{ margin: 0, color: '#dc2626' }}>{error}</p>}
    </section>
  )
}
