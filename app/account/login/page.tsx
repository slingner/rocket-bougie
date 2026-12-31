import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { getCurrentCustomer } from '@/lib/auth'
import LoginForm from './LoginForm'

export const metadata = { title: 'Sign in' }

export default async function LoginPage() {
  if (await getCurrentCustomer()) redirect('/account')
  return (
    <Suspense>
      <LoginForm mode="login" />
    </Suspense>
  )
}
