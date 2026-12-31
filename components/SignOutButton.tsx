'use client'

import { signOut } from '@/lib/auth-actions'

export default function SignOutButton() {
  return (
    <button
      onClick={() => signOut()}
      style={{
        background: 'none',
        border: '1px solid var(--border)',
        borderRadius: '100px',
        padding: '0.5rem 1.1rem',
        fontSize: '0.8rem',
        fontWeight: 500,
        cursor: 'pointer',
        color: 'var(--foreground)',
        fontFamily: 'var(--font-sans)',
        transition: 'opacity 0.15s',
      }}
      className="hover:opacity-60"
    >
      Sign out
    </button>
  )
}
