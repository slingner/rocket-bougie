'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { copyEtsyPhotos, previewEtsyPhotos, setEtsyPhotoSync } from './actions'
import { button, Group, list, panel, ProductLink } from '@/components/admin/marketplace/SyncPanel'
import type { PhotoPreview } from '@/lib/etsy-photos'

interface Props {
  on: boolean
  linkedIds: string[]
  problems: { id: string; title: string; text: string }[]
}

// Photos take a while, so they're done a few products at a time with the progress shown
const COMPARE_AT_ONCE = 4
const COPY_AT_ONCE = 2

export default function EtsyPhotoSync({ on, linkedIds, problems }: Props) {
  const router = useRouter()
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<PhotoPreview[] | null>(null)

  /** Run a job from start to finish, showing any problem. */
  async function run(job: () => Promise<void>) {
    setError('')
    try {
      await job()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    }
    setProgress('')
    router.refresh()
  }

  async function inBatches(ids: string[], size: number, label: string, work: (batch: string[]) => Promise<void>) {
    for (let i = 0; i < ids.length; i += size) {
      setProgress(`${label} ${i + 1} of ${ids.length}…`)
      await work(ids.slice(i, i + size))
    }
  }

  const handleCompare = () => run(async () => {
    setPreview(null)
    const found: PhotoPreview[] = []
    await inBatches(linkedIds, COMPARE_AT_ONCE, 'Comparing listing', async batch => {
      const result = await previewEtsyPhotos(batch)
      if (!result.ok) throw new Error(result.error)
      found.push(...result.listings)
    })
    setPreview(found.filter(p => p.toEtsy.length || p.problem))
  })

  async function copy(ids: string[]) {
    await inBatches(ids, COPY_AT_ONCE, 'Copying photos for listing', async batch => {
      const result = await copyEtsyPhotos(batch)
      if (!result.ok) throw new Error(result.error)
    })
  }

  const turn = async (value: boolean) => {
    setProgress('Saving…')
    const result = await setEtsyPhotoSync(value)
    if (!result.ok) throw new Error(result.error)
  }

  const handleTurnOn = () => run(async () => {
    await turn(true)
    await copy(linkedIds)
    setPreview(null)
  })

  const busy = !!progress
  const total = preview?.reduce((sum, p) => sum + p.toEtsy.length, 0) ?? 0

  return (
    <section style={panel}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem 0.75rem' }}>
        <h2 style={{ fontSize: '0.95rem', fontWeight: 600, margin: 0 }}>Photo sync is {on ? 'on' : 'off'}</h2>
        <span role="status" style={{ opacity: 0.6 }}>{progress && `${progress} Keep this page open.`}</span>
        <span style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem' }}>
          {on ? (
            <>
              <button onClick={() => run(() => copy(linkedIds))} disabled={busy} style={button}>Check all photos now</button>
              <button
                onClick={() => confirm('Stop copying new photos? Photos that were already copied stay where they are.') && run(() => turn(false))}
                disabled={busy}
                style={button}
              >
                Turn off
              </button>
            </>
          ) : (
            <button onClick={handleCompare} disabled={busy} style={button}>See what would be copied</button>
          )}
        </span>
      </div>

      <p style={{ margin: '0.5rem 0 0', opacity: 0.7 }}>
        {on ? 'Photos' : 'When it’s on, photos'} on this site that a linked Etsy listing is missing get added to it. Photos here never
        change, and nothing is deleted from Etsy.
      </p>
      {error && <p style={{ margin: '0.75rem 0 0', color: '#dc2626' }}>{error}</p>}

      {!on && preview && (
        <div style={{ marginTop: '1rem' }}>
          <p style={{ margin: 0, fontWeight: 500 }}>
            {total > 0
              ? `Turning it on would add ${total} photo${total === 1 ? '' : 's'} to Etsy:`
              : 'Your Etsy listings aren’t missing any photos.'}
          </p>
          <ul style={{ ...list, maxHeight: 480 }}>
            {preview.map(p => (
              <li key={p.id}>
                <ProductLink {...p} />
                {p.problem && <span style={{ color: '#dc2626' }}> {p.problem}</span>}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.3rem' }}>
                  {p.toEtsy.map(url => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={url} src={url} alt="" width={56} height={56} style={{ objectFit: 'cover', borderRadius: 4, border: '1px solid var(--border)' }} />
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <button onClick={handleTurnOn} disabled={busy} style={{ ...button, fontWeight: 600 }}>Turn on photo sync</button>
        </div>
      )}

      {on && problems.length > 0 && (
        <Group title="These need a look">
          {problems.map(p => (
            <li key={p.id}><ProductLink {...p} /> <span style={{ color: '#dc2626' }}>{p.text}</span></li>
          ))}
        </Group>
      )}
    </section>
  )
}
