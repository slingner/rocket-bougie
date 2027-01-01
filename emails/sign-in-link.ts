import { letterHtml } from './letter'

export const signInLinkSubject = () => 'Your Rocket Boogie sign-in link'

export const signInLinkHtml = (url: string) => letterHtml({
  title: 'Sign in to your account',
  text: 'Use the button below to sign in. The link works once and expires in 15 minutes.',
  button: 'Sign in',
  url,
  note: "If you didn't ask for this, you can ignore this email. Nobody can sign in without the link.",
})
