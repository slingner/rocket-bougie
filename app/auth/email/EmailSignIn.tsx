'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { completeEmailLogin } from '@/lib/auth-actions'

export default function EmailSignIn() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const redirect = searchParams.get('redirect') ?? '/account'

  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function finish() {
    setLoading(true)
    // Redirects away on success, so anything returned is an error
    const result = await completeEmailLogin(token, redirect)
    if (result?.error) {
      setError(result.error)
      setLoading(false)
    }
  }

  return (
    <main style={{ maxWidth: 460, margin: '3rem auto', padding: '0 1.5rem 6rem', textAlign: 'center' }}>
      <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', fontWeight: 400, letterSpacing: '-0.02em', margin: '0 0 0.75rem' }}>
        Finish signing in
      </h1>

      {error ? (
        <>
          <p style={{ background: '#fee2e2', color: '#991b1b', padding: '0.75rem 1rem', borderRadius: '0.5rem', fontSize: '0.875rem', margin: '0 0 1.5rem' }}>
            {error}
          </p>
          <Link href="/account/login" style={{ color: 'inherit', fontWeight: 500 }}>
            Get a new link
          </Link>
        </>
      ) : (
        <>
          <p style={{ opacity: 0.6, lineHeight: 1.7, margin: '0 0 2rem' }}>
            Press the button to sign in to your Rocket Boogie account.
          </p>
          <button
            onClick={finish}
            disabled={loading || !token}
            style={{
              width: '100%',
              padding: '0.875rem',
              borderRadius: '100px',
              background: 'var(--accent)',
              color: 'var(--foreground)',
              border: '1.5px solid #f09090',
              fontSize: '1rem',
              fontWeight: 600,
              cursor: loading ? 'wait' : 'pointer',
              opacity: loading ? 0.7 : 1,
              fontFamily: 'var(--font-sans)',
            }}
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </>
      )}
    </main>
  )
}
