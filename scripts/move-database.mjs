// Copies the shop's data from Supabase to Cloudflare. Everything in the Cloudflare database is
// replaced, so stop running this once the site is live there. Hidden products are left behind.
//
//   MOVE_KEY=... node scripts/move-database.mjs data.sql
//   npx wrangler d1 execute rocketboogie-db --remote --file data.sql
//
// The rows come from "move-database", a temporary function on Supabase that only answers to MOVE_KEY.

import { readFileSync, writeFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'

const SOURCE = 'https://blrwnsdqucoudycjkjfq.supabase.co/functions/v1/move-database'

// Tables that point at others come after them. Etsy orders come before the products, because adding
// one takes its items off the stock counts, and the copied counts already have that done.
const TABLES = [
  'etsy_orders', 'products', 'product_images', 'shipping_profiles', 'product_variants', 'collections', 'discount_rules', 'discount_codes',
  'customers', 'saved_for_later', 'orders', 'order_items', 'reviews', 'newsletter_subscribers', 'newsletter_campaigns',
  'app_settings',
]

const OLD_PHOTOS = /https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/(?=product-(images|videos)\/)/g
const DATE = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?[+-]\d\d:\d\d$/

/** A value the way SQLite writes it: true as 1, lists as JSON text, dates in UTC. */
function literal(value) {
  if (value === null) return 'NULL'
  if (typeof value === 'boolean') return value ? '1' : '0'
  if (typeof value === 'number') return String(value)
  if (typeof value === 'object') value = JSON.stringify(value)
  if (DATE.test(value)) value = new Date(value).toISOString()
  return `'${value.replace(OLD_PHOTOS, 'https://photos.rocketboogie.com/').replaceAll("'", "''")}'`
}

const res = await fetch(SOURCE, { headers: { 'x-move-key': process.env.MOVE_KEY ?? '' } })
if (!res.ok) throw new Error(`Supabase answered ${res.status}`)
const data = await res.json()

// An empty copy of the new database, to know its columns and to try everything out first
const db = new DatabaseSync(':memory:')
db.exec(readFileSync('d1/schema.sql', 'utf8'))

const lines = [...TABLES].reverse().map(table => `DELETE FROM ${table};`)
const thumbnails = []
for (const table of TABLES) {
  const columns = new Map(db.prepare(`SELECT name, "notnull" AS required FROM pragma_table_info('${table}')`).all().map(c => [c.name, c.required]))
  for (const row of data[table] ?? []) {
    // Leave out columns the new database doesn't have, and let it fill in required ones that were empty
    const fields = Object.entries(row).filter(([name, value]) => columns.has(name) && !(value === null && columns.get(name)))
    // A product's photos don't exist yet when the product is added
    const thumbnail = table === 'products' ? fields.findIndex(([name, value]) => name === 'thumbnail_image_id' && value) : -1
    if (thumbnail >= 0) {
      const [[, value]] = fields.splice(thumbnail, 1)
      thumbnails.push(`UPDATE products SET thumbnail_image_id = ${literal(value)} WHERE id = ${literal(row.id)};`)
    }
    lines.push(`INSERT INTO ${table} (${fields.map(([name]) => name).join(', ')}) VALUES (${fields.map(([, value]) => literal(value)).join(', ')});`)
  }
}
lines.push(...thumbnails)

const sql = lines.join('\n') + '\n'
db.exec(sql)
writeFileSync(process.argv[2], sql)
console.log(Object.fromEntries(TABLES.map(table => [table, db.prepare(`SELECT count(*) AS n FROM ${table}`).get().n])))
if (sql.includes('supabase.co')) console.warn('Some addresses still point at Supabase')
