import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { getCurrentCustomer } from '@/lib/auth'
import LoginForm from '../login/LoginForm'

export const metadata = { title: 'Create account' }

export default async function RegisterPage() {
  if (await getCurrentCustomer()) redirect('/account')
  return (
    <Suspense>
      <LoginForm mode="register" />
    </Suspense>
  )
}
