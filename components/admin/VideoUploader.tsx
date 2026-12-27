'use client'

import { useRef, useState } from 'react'
import { createVideoUpload, setProductVideo } from '@/app/admin/actions'
import { createClient } from '@/lib/supabase/client'

const button: React.CSSProperties = {
  fontSize: '0.8rem', padding: '0.35rem 0.75rem', border: '1px solid var(--border)', borderRadius: 4,
  background: 'transparent', cursor: 'pointer', fontFamily: 'inherit', color: 'var(--foreground)',
}

/** The product's video, with buttons to add, replace or remove it. Changes save right away, like photos. */
export default function VideoUploader({ productId, initialUrl }: { productId: string; initialUrl: string | null }) {
  const [url, setUrl] = useState(initialUrl)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const busy = !!progress

  async function run(job: () => Promise<void>) {
    setError('')
    try {
      await job()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    }
    setProgress('')
  }

  const upload = (file: File) => run(async () => {
    setProgress('Getting the video ready…')
    const { shrinkVideo } = await import('@/lib/shrink-video') // only loaded when it's needed
    const video = await shrinkVideo(file, done => setProgress(`Getting the video ready… ${Math.round(done * 100)}%`))

    // It goes straight to storage, since videos can be too big to pass through the server
    setProgress('Uploading…')
    const { path, token } = await createVideoUpload(productId)
    const { error } = await createClient().storage.from('product-videos')
      .uploadToSignedUrl(path, token, video, { contentType: 'video/mp4', cacheControl: '31536000' })
    if (error) throw new Error(error.message)
    setUrl(await setProductVideo(productId, path))
  })

  const remove = () => run(async () => {
    if (!confirm('Remove this video from the product?')) return
    setProgress('Removing…')
    setUrl(await setProductVideo(productId, null))
  })

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragging(false)
    if (!busy && e.dataTransfer.files[0]) upload(e.dataTransfer.files[0])
  }

  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <input
        ref={fileInput}
        type="file"
        accept="video/*"
        style={{ display: 'none' }}
        onChange={e => {
          if (e.target.files?.[0]) upload(e.target.files[0])
          e.target.value = '' // so the same file can be picked again
        }}
      />

      {url ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: '0.75rem' }}>
          <video
            key={url}
            src={url}
            controls
            muted
            playsInline
            preload="metadata"
            style={{
              height: 240, maxWidth: '100%', borderRadius: '0.5rem', background: 'var(--border)', display: 'block',
              outline: dragging ? '2px solid var(--foreground)' : 'none',
            }}
          />
          <button type="button" onClick={() => fileInput.current?.click()} disabled={busy} style={button}>Replace</button>
          <button type="button" onClick={remove} disabled={busy} style={{ ...button, color: '#991b1b' }}>Remove</button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={busy}
          style={{
            width: '100%', border: `2px dashed ${dragging ? 'var(--foreground)' : 'var(--border)'}`, borderRadius: '0.625rem',
            padding: '1.75rem 1rem', cursor: 'pointer', background: 'transparent', fontFamily: 'inherit', color: 'inherit',
          }}
        >
          <span style={{ display: 'block', fontSize: '0.875rem', opacity: 0.6 }}>Drag a video here, or click to browse</span>
          <span style={{ display: 'block', fontSize: '0.75rem', opacity: 0.35, marginTop: '0.25rem' }}>
            MP4 or MOV. It’s made smaller and the sound is removed.
          </span>
        </button>
      )}

      {progress && <p role="status" style={{ margin: '0.75rem 0 0', fontSize: '0.8rem', opacity: 0.6 }}>{progress} Keep this page open.</p>}
      {error && <p style={{ margin: '0.75rem 0 0', fontSize: '0.8rem', color: '#991b1b' }}>{error}</p>}
    </div>
  )
}
