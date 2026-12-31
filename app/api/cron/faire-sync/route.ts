import { NextResponse } from 'next/server'
import { all, isIn, run } from '@/lib/db/client'
import { allFaireImages, listFaireProducts } from '@/lib/faire'

export async function GET(request: Request) {
  // Only the site's own schedule may call this (worker.ts)
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // Fetch all Faire products in 2–3 paginated API calls
    const faireProducts = await listFaireProducts()
    const faireImageIds = new Set(faireProducts.flatMap(p => allFaireImages(p).map(i => i.id)))

    // Find our tracked images whose Faire ID is no longer on Faire
    const trackedImages = await all<{ id: string; faire_image_id: string }>(
      `SELECT id, faire_image_id FROM product_images WHERE synced_to_faire = 1 AND faire_image_id IS NOT NULL`
    )
    const toReset = trackedImages.filter(image => !faireImageIds.has(image.faire_image_id))

    if (toReset.length > 0) {
      await run(
        `UPDATE product_images SET synced_to_faire = 0, faire_image_id = NULL WHERE ${isIn('id')}`,
        [JSON.stringify(toReset.map(image => image.id))]
      )
    }

    console.log(`[Faire cron] Checked ${faireImageIds.size} Faire images. Reset ${toReset.length} images as unsynced.`)

    return NextResponse.json({
      ok: true,
      faireProducts: faireProducts.length,
      faireImages: faireImageIds.size,
      reset: toReset.length,
    })
  } catch (err) {
    console.error('[Faire cron] Error:', err)
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
