import { SITE_URL } from '@/lib/site'
import { NextResponse } from 'next/server'
import { listUnshippedOrders } from '@/lib/db/orders'
import { FROM_EMAIL, sendEmail } from '@/lib/resend'
import { unshippedReminderHtml, unshippedReminderSubject } from '@/emails/unshipped-reminder'

// Paid orders older than this many days that aren't marked fulfilled get included in the reminder
const REMIND_AFTER_DAYS = 2

// Runs once a day (see worker.ts) and emails the admin a list of orders waiting to ship
export async function GET(request: Request) {
  // Only the site's own schedule may call this (worker.ts)
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const cutoff = new Date(Date.now() - REMIND_AFTER_DAYS * 24 * 60 * 60 * 1000).toISOString()
  const orders = await listUnshippedOrders(cutoff)
  if (orders.length === 0) {
    return NextResponse.json({ ok: true, unshipped: 0 })
  }

  const base = SITE_URL
  const now = Date.now()

  await sendEmail({
    from: FROM_EMAIL,
    to: process.env.ADMIN_EMAIL!,
    subject: unshippedReminderSubject(orders.length),
    html: unshippedReminderHtml(
      orders.map((o) => ({
        orderNumber: o.order_number,
        customerName: o.shipping_name,
        total: o.total,
        daysWaiting: Math.floor((now - new Date(o.created_at).getTime()) / (24 * 60 * 60 * 1000)),
        adminUrl: `${base}/admin/orders/${o.id}`,
      })),
      `${base}/admin/orders`,
    ),
  })

  console.log(`[Unshipped cron] Sent reminder for ${orders.length} orders.`)
  return NextResponse.json({ ok: true, unshipped: orders.length })
}
