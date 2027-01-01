import { letterHtml } from './letter'

export const newsletterConfirmSubject = () => 'Confirm your email for 10% off'

export const newsletterConfirmHtml = (url: string) => letterHtml({
  title: 'Confirm your email',
  text: "Thanks for signing up! Confirm your email and we'll send your 10% off code.",
  button: 'Confirm my email',
  url,
  note: "If you didn't sign up, you can ignore this email and you won't hear from us again.",
})
