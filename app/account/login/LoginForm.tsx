'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import LetterCard from '@/components/LetterCard'
import Nav from '@/components/Nav'
import { useTurnstile } from '@/components/useTurnstile'
import { requestLoginLink } from '@/lib/auth-actions'

const ERRORS: Record<string, string> = {
  signin_failed: 'Sign-in failed. Please try again.',
  google_unavailable: 'Google sign-in is not available right now. Use your email instead.',
}

// One form for both "Sign in" and "Create account". Signing in with Google or an emailed link
// makes the account if there isn't one yet, so there are no passwords.
export default function LoginForm({ mode }: { mode: 'login' | 'register' }) {
  const searchParams = useSearchParams()
  const redirect = searchParams.get('redirect') ?? '/account'

  const [email, setEmail] = useState(searchParams.get('email') ?? '')
  const [error, setError] = useState<string | null>(ERRORS[searchParams.get('error') ?? ''] ?? null)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const { containerRef, prepare, getToken, reset } = useTurnstile('sign-in')

  function handleGoogleSignIn() {
    setGoogleLoading(true)
    window.location.href = `/auth/google?redirect=${encodeURIComponent(redirect)}`
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const { error } = await requestLoginLink(email, await getToken(), redirect)
      if (!error) return setSent(true)
      setError(error)
    } catch {
      setError('Something went wrong. Please try again.')
    }
    reset()
    setLoading(false)
  }

  if (sent) {
    return (
      <>
        <Nav />
        <LetterCard title="Check your email">
          <p>
            We sent a sign-in link to <strong>{email}</strong>. It works once and expires in 15 minutes.
          </p>
        </LetterCard>
      </>
    )
  }

  return (
    <>
      <Nav />
      <main style={{ maxWidth: 460, margin: '3rem auto', padding: '0 1.5rem 6rem', minHeight: '600px' }}>

        {/* Tab switcher */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          background: '#ede9e3',
          borderRadius: '100px',
          padding: '4px',
          marginBottom: '2rem',
        }}>
          <Tab href="/account/login" selected={mode === 'login'}>Sign in</Tab>
          <Tab href="/account/register" selected={mode === 'register'}>Create account</Tab>
        </div>

        {/* Heading */}
        <h1 style={{
          fontFamily: 'var(--font-serif)',
          fontSize: '2rem',
          fontWeight: 400,
          letterSpacing: '-0.02em',
          margin: '0 0 1.75rem',
        }}>
          {mode === 'login' ? 'Welcome back' : 'Create your account'}
        </h1>

        {/* Google button */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={googleLoading}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.625rem',
            width: '100%',
            padding: '0.875rem',
            borderRadius: '100px',
            border: '1.5px solid var(--border)',
            background: 'white',
            fontSize: '0.95rem',
            fontWeight: 500,
            cursor: googleLoading ? 'wait' : 'pointer',
            opacity: googleLoading ? 0.6 : 1,
            fontFamily: 'var(--font-sans)',
            color: 'var(--foreground)',
            marginBottom: '1.25rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
            transition: 'box-shadow 0.15s, border-color 0.15s',
          }}
        >
          <GoogleIcon />
          {googleLoading ? 'Redirecting…' : 'Continue with Google'}
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
          <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          <span style={{ fontSize: '0.75rem', opacity: 0.4, letterSpacing: '0.05em', textTransform: 'uppercase' }}>or</span>
          <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {error && (
            <p style={{
              background: '#fee2e2',
              color: '#991b1b',
              padding: '0.75rem 1rem',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              margin: 0,
            }}>
              {error}
            </p>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label htmlFor="email" style={{ fontSize: '0.8rem', fontWeight: 500, opacity: 0.6 }}>Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onFocus={() => { prepare().catch(() => {}) }}
              required
              autoComplete="email"
              style={inputStyle}
            />
            {/* The bot check. Empty unless it needs the visitor to tick a box */}
            <div ref={containerRef} />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: '0.25rem',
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
              transition: 'opacity 0.15s',
            }}
          >
            {loading ? 'Sending…' : 'Email me a sign-in link'}
          </button>
        </form>
      </main>
    </>
  )
}

function Tab({ href, selected, children }: { href: string; selected: boolean; children: React.ReactNode }) {
  const style: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0.65rem 1rem',
    borderRadius: '100px',
    fontSize: '0.9rem',
    fontFamily: 'var(--font-sans)',
    color: 'var(--foreground)',
  }
  return selected ? (
    <span style={{ ...style, background: 'var(--accent)', border: '1.5px solid #f09090', fontWeight: 600, userSelect: 'none' }}>
      {children}
    </span>
  ) : (
    <Link href={href} style={{ ...style, fontWeight: 500, opacity: 0.5, textDecoration: 'none', transition: 'opacity 0.15s' }}>
      {children}
    </Link>
  )
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z" fill="#4285F4"/>
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z" fill="#34A853"/>
      <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z" fill="#FBBC05"/>
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z" fill="#EA4335"/>
    </svg>
  )
}

const inputStyle: React.CSSProperties = {
  padding: '0.75rem 1rem',
  borderRadius: '0.625rem',
  border: '1px solid var(--border)',
  background: 'white',
  fontSize: '1rem',
  fontFamily: 'var(--font-sans)',
  color: 'var(--foreground)',
  width: '100%',
  boxSizing: 'border-box',
  outline: 'none',
}
