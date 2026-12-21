import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { resend, FROM_EMAIL } from '@/lib/resend'
import { unshippedReminderHtml, unshippedReminderSubject } from '@/emails/unshipped-reminder'

// Paid orders older than this many days that aren't marked fulfilled get included in the reminder
const REMIND_AFTER_DAYS = 2

function siteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return 'https://rocketboogie.com'
}

// Runs once a day (see vercel.json) and emails the admin a list of orders waiting to ship
export async function GET(request: Request) {
  // Verify this is being called by Vercel Cron
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const cutoff = new Date(Date.now() - REMIND_AFTER_DAYS * 24 * 60 * 60 * 1000).toISOString()

  const supabase = await createAdminClient()
  const { data: orders, error } = await supabase
    .from('orders')
    .select('id, order_number, shipping_name, total, created_at')
    .eq('status', 'paid')
    .or('fulfillment_status.is.null,fulfillment_status.neq.fulfilled')
    .lte('created_at', cutoff)
    .order('created_at', { ascending: true })

  if (error) {
    console.error('[Unshipped cron] Failed to fetch orders:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  if (!orders || orders.length === 0) {
    return NextResponse.json({ ok: true, unshipped: 0 })
  }

  const base = siteUrl()
  const now = Date.now()

  await resend.emails.send({
    from: FROM_EMAIL,
    to: process.env.ADMIN_EMAIL!,
    subject: unshippedReminderSubject(orders.length),
    html: unshippedReminderHtml(
      orders.map((o) => ({
        orderNumber: o.order_number,
        customerName: o.shipping_name,
        total: Number(o.total),
        daysWaiting: Math.floor((now - new Date(o.created_at).getTime()) / (24 * 60 * 60 * 1000)),
        adminUrl: `${base}/admin/orders/${o.id}`,
      })),
      `${base}/admin/orders`,
    ),
  })

  console.log(`[Unshipped cron] Sent reminder for ${orders.length} orders.`)
  return NextResponse.json({ ok: true, unshipped: orders.length })
}
