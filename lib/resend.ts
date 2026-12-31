import { Resend, type CreateEmailOptions } from 'resend'

export const FROM_EMAIL = 'Rocket Boogie Co. <orders@rocketboogie.com>'

let resend: Resend | null = null
// Made when it's first needed, since the key isn't there while the site is being built
const getResend = () => (resend ??= new Resend(process.env.RESEND_API_KEY))

/** Send an email. Throws if Resend turns it down. */
export async function sendEmail(email: CreateEmailOptions): Promise<void> {
  const { error } = await getResend().emails.send(email)
  if (error) throw new Error(`Resend: ${error.message}`)
}

/** Send up to 100 emails at once. */
export async function sendEmails(emails: CreateEmailOptions[]): Promise<void> {
  const { error } = await getResend().batch.send(emails)
  if (error) throw new Error(`Resend: ${error.message}`)
}
