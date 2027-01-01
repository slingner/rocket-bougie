'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import LetterCard from '@/components/LetterCard'
import { confirmSubscription, type ConfirmResult } from '@/lib/newsletter-actions'

/** Confirms as soon as the page opens, so the only click is the one in the email. */
export default function ConfirmSubscription() {
  const token = useSearchParams().get('token') ?? ''
  const [result, setResult] = useState<ConfirmResult | 'loading' | 'failed'>('loading')
  const started = useRef(false)

  async function confirm() {
    setResult('loading')
    setResult(await confirmSubscription(token).catch(() => 'failed' as const))
  }

  useEffect(() => {
    // React runs this twice in development
    if (started.current) return
    started.current = true
    void confirm()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (result === 'loading') {
    return <LetterCard title="Just a moment"><p>We’re confirming your email.</p></LetterCard>
  }

  if (result === 'failed') {
    return (
      <LetterCard title="That didn’t work">
        <p role="alert">Something went wrong. Please try again.</p>
        <button className="letter-button" onClick={confirm}>Try again</button>
      </LetterCard>
    )
  }

  if (result === 'expired') {
    return (
      <LetterCard title="You need a new link">
        <p role="alert">This link has expired. You can sign up again at the bottom of any page.</p>
      </LetterCard>
    )
  }

  return (
    <LetterCard title="You’re on the list">
      <p>
        {result === 'code-sent' && 'We just emailed your 10% off code.'}
        {result === 'already-had-code' && 'We’ve already emailed your 10% off code, so check your inbox for it.'}
        {result === 'code-failed' && 'We had trouble sending your 10% off code. Contact us and we’ll sort it out.'}
      </p>
      {result === 'code-failed'
        ? <Link className="letter-button" href="/contact">Contact us</Link>
        : <Link className="letter-button" href="/shop">Browse the shop</Link>}
    </LetterCard>
  )
}
