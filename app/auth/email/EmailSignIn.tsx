'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import LetterCard from '@/components/LetterCard'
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

  if (error) {
    return (
      <LetterCard title="You need a new link">
        <p role="alert">{error}</p>
        <Link className="letter-button" href="/account/login">Get a new link</Link>
      </LetterCard>
    )
  }

  return (
    <LetterCard title="Finish signing in">
      <p>Press the button to sign in to your Rocket Boogie account.</p>
      <button className="letter-button" onClick={finish} disabled={loading || !token}>
        {loading ? 'Signing in…' : 'Sign in'}
      </button>
    </LetterCard>
  )
}
