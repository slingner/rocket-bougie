// Sending email.
//
// Emails someone is waiting for (orders, sign-in links) go out through Cloudflare (the EMAIL binding
// in wrangler.jsonc). If Cloudflare can't send one, it goes through Resend instead. An address
// Cloudflare refuses is never tried again, since emailing it anyway would hurt how the rest of our
// email is treated.
//
// Newsletters, welcome codes and cart reminders go through Resend, because Cloudflare's email service
// isn't for marketing.

import { getCloudflareContext } from '@opennextjs/cloudflare'
import { Resend } from 'resend'
import { SITE_URL } from './site'

// In December 2026 bots used the newsletter form to email hundreds of strangers from rocketboogie.com,
// and Gmail started putting everything from it in spam. Email people are waiting for now comes from
// its own subdomain, which Gmail judges separately. Keep marketing off it. Replies go to our usual address.
const FROM = { name: 'Rocket Boogie Co.', email: 'orders@mail.rocketboogie.com' }
const REPLY_TO = 'orders@rocketboogie.com'

// Newsletters and everything else sent through Resend have their own subdomain too
const RESEND_FROM = 'Rocket Boogie Co. <hello@news.rocketboogie.com>'

// Cloudflare's codes for an address that bounced, marked us as spam or was turned down
const ADDRESS_REFUSED = ['E_RECIPIENT_SUPPRESSED', 'E_DELIVERY_FAILED']

export type Email = {
  to: string
  subject: string
  html?: string
  text?: string
  replyTo?: string
  headers?: Record<string, string>
}

/** Send an email someone is waiting for. Throws if it can't be sent. */
export async function sendEmail(email: Email): Promise<void> {
  try {
    await getCloudflareContext().env.EMAIL.send({
      from: FROM,
      replyTo: REPLY_TO,
      ...email,
      text: email.text ?? textFromHtml(email.html),
    })
  } catch (err) {
    if (ADDRESS_REFUSED.includes((err as { code?: string }).code ?? '')) throw err
    console.warn('Cloudflare could not send an email, so it is going through Resend:', err)
    await sendWithResend(email)
  }
}

/** Send a marketing email, or one that should go out later. Throws if it can't be sent. */
export async function sendWithResend(email: Email, sendAt?: Date): Promise<void> {
  const { error } = await getResend().emails.send({ ...resendEmail(email), scheduledAt: sendAt?.toISOString() })
  if (error) throw new Error(`Resend: ${error.message}`)
}

/** Send up to 100 newsletters at once. */
export async function sendNewsletters(emails: Email[]): Promise<void> {
  const { error } = await getResend().batch.send(emails.map(resendEmail))
  if (error) throw new Error(`Resend: ${error.message}`)
}

const getResend = () => new Resend(process.env.RESEND_API_KEY)

const resendEmail = (email: Email) => ({
  ...email,
  from: RESEND_FROM,
  replyTo: email.replyTo ?? REPLY_TO,
  text: email.text ?? textFromHtml(email.html),
})

/** The plain text version of an email. Spam filters trust an email more when it has one. */
function textFromHtml(html = ''): string {
  return html
    .replace(/<head[\s\S]*?<\/head>|<!--[\s\S]*?-->/g, '')
    .replace(/\s+/g, ' ')
    .replace(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g, (_, url, label) => {
      const words = label.replace(/<[^>]*>/g, '').trim()
      return words ? `${words}: ${url}` : ''
    })
    .replace(/<br[^>]*>|<\/(p|tr|td|div|h\d|li)>/g, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&zwnj;/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&')
    .replace(/ *\n\s*/g, '\n\n')
    .trim()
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
