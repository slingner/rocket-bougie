// Private settings, such as the Etsy sign-in. Never send these to the browser.

import { all, batch, isIn, nowIso, run, statement } from './client'

/** The saved values by key. Ones that were never saved are left out. */
export async function getSettings(keys: string[]): Promise<Partial<Record<string, string>>> {
  const rows = await all<{ key: string; value: string }>(
    `SELECT key, value FROM app_settings WHERE ${isIn('key')}`, [JSON.stringify(keys)]
  )
  return Object.fromEntries(rows.map(row => [row.key, row.value]))
}

export async function saveSettings(settings: Record<string, string>): Promise<void> {
  await batch(Object.entries(settings).map(([key, value]) => statement(
    `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    [key, value, nowIso()]
  )))
}

export async function deleteSettings(keys: string[]): Promise<void> {
  await run(`DELETE FROM app_settings WHERE ${isIn('key')}`, [JSON.stringify(keys)])
}
