import { Suspense } from 'react'
import Nav from '@/components/Nav'
import EmailSignIn from './EmailSignIn'

export const metadata = { title: 'Sign in' }

// Where an emailed sign-in link lands. The visitor presses a button to finish,
// because mail scanners open links automatically and would otherwise use the
// one-time link up before the person does.
export default function EmailSignInPage() {
  return (
    <>
      <Nav />
      <Suspense>
        <EmailSignIn />
      </Suspense>
    </>
  )
}
