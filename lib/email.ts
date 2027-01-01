// Sending email.
//
// Emails go out through Cloudflare (the EMAIL binding in wrangler.jsonc). If Cloudflare can't send
// one, it goes through Resend instead so orders and sign-in links still arrive. An address Cloudflare
// refuses is never tried again, since emailing it anyway would hurt how the rest of our email is treated.

import { getCloudflareContext } from '@opennextjs/cloudflare'
import { Resend } from 'resend'
import { SITE_URL } from './site'

const FROM = { name: 'Rocket Boogie Co.', email: 'orders@rocketboogie.com' }

// Cloudflare's codes for an address that bounced, marked us as spam or was turned down
const ADDRESS_REFUSED = ['E_RECIPIENT_SUPPRESSED', 'E_DELIVERY_FAILED']

export type Email = {
  to: string
  subject: string
  from?: { name: string; email: string }
  html?: string
  text?: string
  replyTo?: string
  headers?: Record<string, string>
}

/** Send an email. Throws if it can't be sent. Newsletters turn `backup` off, so they never use Resend. */
export async function sendEmail({ from = FROM, ...email }: Email, { backup = true } = {}): Promise<void> {
  try {
    await getCloudflareContext().env.EMAIL.send({ from, ...email })
  } catch (err) {
    if (!backup || ADDRESS_REFUSED.includes((err as { code?: string }).code ?? '')) throw err
    console.warn('Cloudflare could not send an email, so it is going through Resend:', err)
    await sendWithResend({ from, ...email })
  }
}

/** Send an email at a later time. Cloudflare can't do this, so these go through Resend. */
export async function sendEmailLater(email: Email, sendAt: Date): Promise<void> {
  await sendWithResend(email, sendAt)
}

async function sendWithResend({ from = FROM, html, text = '', ...email }: Email, sendAt?: Date): Promise<void> {
  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
    ...email,
    from: `${from.name} <${from.email}>`,
    html,
    text,
    scheduledAt: sendAt?.toISOString(),
  })
  if (error) throw new Error(`Resend: ${error.message}`)
}

/**
 * The unsubscribe link for a newsletter email, and the headers that make Gmail, Yahoo and Apple Mail
 * show their own Unsubscribe button (it calls app/api/unsubscribe).
 */
export function unsubscribeLink(token: string): { url: string; headers: Record<string, string> } {
  return {
    url: `${SITE_URL}/unsubscribe?token=${token}`,
    headers: {
      'List-Unsubscribe': `<${SITE_URL}/api/unsubscribe?token=${token}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  }
}
