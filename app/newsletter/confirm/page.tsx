import { Suspense } from 'react'
import Nav from '@/components/Nav'
import ConfirmSubscription from './ConfirmSubscription'

export const metadata = { title: 'Confirm your email | Rocket Boogie Co.' }

// Where the link in the newsletter confirmation email lands
export default function ConfirmSubscriptionPage() {
  return (
    <>
      <Nav />
      <Suspense>
        <ConfirmSubscription />
      </Suspense>
    </>
  )
}
