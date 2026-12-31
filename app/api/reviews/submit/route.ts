import { SITE_URL } from '@/lib/site'
import { NextRequest, NextResponse } from 'next/server'
import { getReviewByToken, submitReview } from '@/lib/db/reviews'
import { FROM_EMAIL, sendEmail } from '@/lib/resend'
import { reviewNotificationHtml, reviewNotificationSubject } from '@/emails/review-notification'

export async function POST(req: NextRequest) {
  const { token, rating, body, customerName } = await req.json()

  if (!token || typeof rating !== 'number' || rating < 1 || rating > 5) {
    return NextResponse.json({ error: 'Invalid submission' }, { status: 400 })
  }

  const review = await getReviewByToken(token)

  if (!review) {
    return NextResponse.json({ error: 'Invalid review link' }, { status: 404 })
  }
  const saved = await submitReview(review.id, { rating, body: body || null, customer_name: customerName || 'Anonymous' })
  if (!saved) {
    return NextResponse.json({ error: 'This review link has already been used' }, { status: 409 })
  }

  // Notify admin
  try {
    const productTitle = review.product_title ?? 'Unknown product'
    const adminUrl = `${SITE_URL}/admin/reviews`

    await sendEmail({
      from: FROM_EMAIL,
      to: process.env.ADMIN_EMAIL!,
      subject: reviewNotificationSubject(productTitle, rating),
      html: reviewNotificationHtml({
        productTitle,
        rating,
        body: body || null,
        customerName: customerName || 'Anonymous',
        adminUrl,
      }),
    })
  } catch (emailErr) {
    console.error('Failed to send review notification:', emailErr)
  }

  return NextResponse.json({ ok: true })
}
