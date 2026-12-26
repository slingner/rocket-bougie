// Etsy tag + material generator.
// Mini prints, stickers, and greeting cards use fixed optimized lists.
// Art prints use Claude to generate product-specific SEO tags.

import Anthropic from '@anthropic-ai/sdk'
import { cleanEtsyTags } from './etsy-utils'
import { stripHtml } from './formatting'

// ─── Fixed lists ────────────────────────────────────────────────────────────

const FIXED_TAGS: Record<string, string[]> = {
  'Mini Print': [
    'mini art prints', 'postcard wall art', '4x6 art print',
    'small wall decor', 'gallery wall art', 'affordable art',
    'postcard art print', 'mini poster card', 'desk decor art',
    'gift under 10', 'stocking stuffer', 'apartment wall art',
    'snail mail postcard',
  ],
  'Sticker': [
    'vinyl stickers', 'waterproof stickers', 'laptop stickers',
    'water bottle decal', 'durable vinyl decal', 'UV resistant sticker',
    'aesthetic stickers', 'custom vinyl sticker', 'die cut stickers',
    'matte finish sticker', 'indoor stickers', 'notebook stickers',
    'scratch resistant',
  ],
  'Sticker Pack': [
    'vinyl stickers', 'waterproof stickers', 'laptop stickers',
    'water bottle decal', 'durable vinyl decal', 'UV resistant sticker',
    'aesthetic stickers', 'custom vinyl sticker', 'die cut stickers',
    'matte finish sticker', 'indoor stickers', 'notebook stickers',
    'scratch resistant',
  ],
}

const FIXED_MATERIALS: Record<string, string[]> = {
  'Print': [
    'premium cardstock', 'matte finish print', 'thick paper stock',
    'heavy cardstock', 'uncoated cardstock', 'matte cardstock',
    'archival paper', 'museum quality paper', 'acid free paper',
    'sustainable paper', 'eco friendly paper', 'professional print',
    'high quality print',
  ],
  'Mini Print': [
    'premium cardstock', 'matte finish print', 'thick paper stock',
    'heavy cardstock', 'uncoated cardstock', 'matte cardstock',
    'archival paper', 'museum quality paper', 'acid free paper',
    'sustainable paper', 'eco friendly paper', 'professional print',
    'high quality print',
  ],
  'Sticker': [
    'Vinyl', 'Adhesive', 'Laminate',
    'Polyvinyl chloride', 'Acrylic adhesive', 'Protective film',
    'Polymer', 'Backing paper', 'UV stabilizer',
    'Matte finish', 'Water resistant coating', 'Water resistant material',
    'Permanent adhesive',
  ],
  'Sticker Pack': [
    'Vinyl', 'Adhesive', 'Laminate',
    'Polyvinyl chloride', 'Acrylic adhesive', 'Protective film',
    'Polymer', 'Backing paper', 'UV stabilizer',
    'Matte finish', 'Water resistant coating', 'Water resistant material',
    'Permanent adhesive',
  ],
  'Greeting Card': [
    'premium cardstock', 'matte finish print', 'thick paper stock',
    'heavy cardstock', 'uncoated cardstock', 'matte cardstock',
    'archival paper', 'museum quality paper', 'acid free paper',
    'sustainable paper', 'eco friendly paper', 'professional print',
    'high quality print',
  ],
}

// ─── AI-generated tags for art prints ───────────────────────────────────────

async function generateArtPrintTags(
  title: string,
  description: string,
  existingTags: string[],
): Promise<string[]> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    console.warn('[etsy-seo] ANTHROPIC_API_KEY not set, falling back to title-based tags')
    return []
  }

  const client = new Anthropic({ apiKey, timeout: 15_000, maxRetries: 1 })

  const prompt = `Generate exactly 13 Etsy tags for an art print listing. Return ONLY a JSON array of 13 strings, no explanation.

Rules:
- Each tag must be 20 characters or fewer
- Lowercase only
- No special characters (no hyphens, accents, slashes)
- Multi-word phrases are better than single words
- Should describe the subject, style, room use, and gift potential
- Think about what buyers actually search for on Etsy

Product title: ${title}
Categories/themes: ${existingTags.join(', ')}
Description: ${stripHtml(description).slice(0, 300)}

Return only the JSON array, e.g.: ["tag one", "tag two", ...]`

  const message = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 256,
    messages: [{ role: 'user', content: prompt }],
  })

  const text = message.content.find(block => block.type === 'text')?.text ?? ''
  const tags: unknown = JSON.parse(text.match(/\[[\s\S]*\]/)?.[0] ?? '[]')
  return Array.isArray(tags) ? tags.filter(t => typeof t === 'string') : []
}

function fallbackArtPrintTags(title: string, existingTags: string[]): string[] {
  const base = ['art print', 'wall art', 'wall decor', 'home decor', 'giclee print', 'fine art print', 'illustration', 'room decor', 'art poster']
  const titleWords = title.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 2)
  const tagPhrases = existingTags.flatMap(t => {
    const lc = t.toLowerCase()
    if (/\b(art|print)s?\b/.test(lc)) return [lc]
    return [`${lc} art`, `${lc} print`].filter(p => p.length <= 20)
  })
  return [...tagPhrases, ...base, ...titleWords]
}

// ─── Main export ─────────────────────────────────────────────────────────────

export async function generateEtsyTagsAndMaterials(
  title: string,
  productType: string,
  existingTags: string[],
  description: string,
): Promise<{ tags: string[]; materials: string[] }> {
  const materials = FIXED_MATERIALS[productType] ?? FIXED_MATERIALS['Print']

  if (FIXED_TAGS[productType]) return { tags: FIXED_TAGS[productType], materials }

  // The written tags are a bonus, so a problem with them shouldn't stop the listing
  let written: string[] = []
  if (productType === 'Print') {
    try {
      written = await generateArtPrintTags(title, description, existingTags)
    } catch (err) {
      console.error('[etsy-seo] could not write tags:', err)
    }
  }
  // Fallback tags fill any of the 13 spots left over
  return { tags: cleanEtsyTags([...written, ...fallbackArtPrintTags(title, existingTags)]), materials }
}
