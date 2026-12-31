import { SITE_URL } from '@/lib/site'
import { isInStock } from '@/lib/stock'
import { listProducts } from '@/lib/db/products'

// Product catalog feed for Pinterest (Ads → Catalogs → data source URL).
// Pinterest re-downloads this on a schedule, so it always reflects the current
// products, prices and stock in the database. One row per variant; variants of the
// same product share item_group_id.

export const dynamic = 'force-dynamic'


const COLUMNS = [
  'id',
  'item_group_id',
  'title',
  'description',
  'link',
  'image_link',
  'additional_image_link',
  'price',
  'sale_price',
  'availability',
  'condition',
  'brand',
  'product_type',
] as const

function csvCell(value: string) {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

function stripHtml(html: string | null) {
  return (html ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

function money(amount: number) {
  return `${Number(amount).toFixed(2)} USD`
}

export async function GET() {
  const rows: string[] = [COLUMNS.join(',')]

  for (const product of await listProducts()) {
    if (product.fulfillment_service === 'gift_card') continue
    const images = product.product_images
    if (images.length === 0) continue // Pinterest requires an image

    const mainImage = product.thumbnail_image_id
      ? (images.find((img) => img.id === product.thumbnail_image_id) ?? images[0])
      : images[0]
    const description =
      stripHtml(product.description) || stripHtml(product.seo_description) || product.title

    for (const v of product.product_variants) {
      // "Default Title" is the placeholder for products without real options
      const options = v.option1_name === 'Title'
        ? []
        : [v.option1_value, v.option2_value, v.option3_value].filter(Boolean)
      const title = options.length ? `${product.title} - ${options.join(' / ')}` : product.title

      const variantImage = v.image_id ? images.find((img) => img.id === v.image_id) : undefined
      const image = variantImage ?? mainImage
      const additionalImages = images
        .filter((img) => img.id !== image.id)
        .slice(0, 10)
        .map((img) => img.url)
        .join(',')

      const onSale = v.compare_at_price != null && Number(v.compare_at_price) > Number(v.price)
      const inStock = isInStock(v)

      const row: Record<(typeof COLUMNS)[number], string> = {
        id: v.id, // matches product_id sent by the Pinterest Tag and Conversions API
        item_group_id: product.id,
        title: title.slice(0, 500),
        description: description.slice(0, 10000),
        link: `${SITE_URL}/products/${product.handle}`,
        image_link: image.url,
        additional_image_link: additionalImages,
        price: money(onSale ? Number(v.compare_at_price) : v.price),
        sale_price: onSale ? money(v.price) : '',
        availability: inStock ? 'in stock' : 'out of stock',
        condition: 'new',
        brand: 'Rocket Boogie Co.',
        product_type: product.product_type ?? '',
      }

      rows.push(COLUMNS.map((col) => csvCell(row[col])).join(','))
    }
  }

  return new Response(rows.join('\n') + '\n', {
    headers: { 'Content-Type': 'text/csv; charset=utf-8' },
  })
}
