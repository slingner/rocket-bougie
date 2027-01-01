'use client'

// Cloudflare Turnstile in the browser. The widget is invisible unless
// Cloudflare wants the visitor to tick a box, and its script only loads once
// someone starts filling in a form, so ordinary page views don't load it.

import { useCallback, useEffect, useRef } from 'react'

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string
  reset: (widgetId: string) => void
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const TOKEN_TIMEOUT_MS = 20_000

let scriptPromise: Promise<void> | null = null

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve()
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = SCRIPT_URL
      script.async = true
      script.onload = () => resolve()
      script.onerror = () => {
        scriptPromise = null
        reject(new Error('Could not load the verification check'))
      }
      document.head.appendChild(script)
    })
  }
  return scriptPromise
}

/**
 * Returns a ref for the element the widget goes in, `prepare()` to load it
 * early (call on input focus), `getToken()` for a fresh token when the form is
 * submitted, and `reset()` to get a new token after a failed submit.
 */
export function useTurnstile(action: string) {
  const containerRef = useRef<HTMLDivElement>(null)
  const widgetId = useRef<string | null>(null)
  const token = useRef<string | null>(null)
  const waiting = useRef<((value: string) => void)[]>([])
  const failure = useRef<((error: Error) => void)[]>([])

  const prepare = useCallback(async () => {
    if (widgetId.current || !containerRef.current) return
    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
    if (!siteKey) throw new Error('Verification is not set up')

    await loadScript()
    if (widgetId.current || !containerRef.current || !window.turnstile) return

    widgetId.current = window.turnstile.render(containerRef.current, {
      sitekey: siteKey,
      action,
      appearance: 'interaction-only',
      'refresh-expired': 'auto',
      callback: (value: string) => {
        token.current = value
        waiting.current.splice(0).forEach(resolve => resolve(value))
        failure.current = []
      },
      'expired-callback': () => { token.current = null },
      'error-callback': () => {
        token.current = null
        failure.current.splice(0).forEach(reject => reject(new Error('Verification failed')))
        waiting.current = []
      },
    })
  }, [action])

  const getToken = useCallback(async (): Promise<string> => {
    await prepare()
    if (token.current) return token.current
    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Verification timed out')), TOKEN_TIMEOUT_MS)
      waiting.current.push(value => { clearTimeout(timer); resolve(value) })
      failure.current.push(error => { clearTimeout(timer); reject(error) })
    })
  }, [prepare])

  // A token can only be used once, so get a new one after each submit
  const reset = useCallback(() => {
    token.current = null
    if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current)
  }, [])

  useEffect(() => () => {
    if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current)
  }, [])

  return { containerRef, prepare, getToken, reset }
}
