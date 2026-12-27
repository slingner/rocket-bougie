import { NextResponse } from 'next/server'
import { syncAllPhotos } from '@/lib/etsy-photos'

export const maxDuration = 60

// Runs once a day (see vercel.json) and sends Etsy any photos its listings are missing
export async function GET(request: Request) {
  // Verify this is being called by Vercel Cron
  if (request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    await syncAllPhotos()
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[etsy] daily photo check failed:', err)
    return NextResponse.json({ error: 'Photo check failed' }, { status: 500 })
  }
}
