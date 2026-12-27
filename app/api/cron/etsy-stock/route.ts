import { NextResponse } from 'next/server'
import { syncStock } from '@/lib/etsy-stock'

export const maxDuration = 60

// Runs once a day (see vercel.json) and fixes any Etsy stock that an instant update missed
export async function GET(request: Request) {
  // Verify this is being called by Vercel Cron
  if (request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    await syncStock()
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[etsy] daily stock check failed:', err)
    return NextResponse.json({ error: 'Stock check failed' }, { status: 500 })
  }
}
