// Shipping profiles: what a kind of item costs to ship, and the package it ships in.

import { all, first, insertRow, isIn, run, updateRows } from './client'

export type AdminShippingProfile = {
  id: string
  name: string
  description: string | null
  base_price: number
  additional_price: number
  sort_order: number
  active: boolean
  pounds: number | null
  length_in: number | null
  width_in: number | null
  height_in: number | null
  parcel_type: string
}

type Row = Omit<AdminShippingProfile, 'active'> & { active: number }
const toProfile = (row: Row): AdminShippingProfile => ({ ...row, active: !!row.active })

export async function listShippingProfiles(): Promise<AdminShippingProfile[]> {
  return (await all<Row>(`SELECT * FROM shipping_profiles ORDER BY sort_order, rowid`)).map(toProfile)
}

async function getShippingProfile(id: string): Promise<AdminShippingProfile | null> {
  const row = await first<Row>(`SELECT * FROM shipping_profiles WHERE id = ?`, [id])
  return row && toProfile(row)
}

export async function addShippingProfile(fields: Partial<AdminShippingProfile>) {
  const id = crypto.randomUUID()
  await insertRow('shipping_profiles', { ...fields, id })
  return getShippingProfile(id)
}

export async function updateShippingProfile(id: string, fields: Partial<AdminShippingProfile>) {
  await updateRows('shipping_profiles', fields, 'id = ?', [id])
  return getShippingProfile(id)
}

export async function removeShippingProfile(id: string): Promise<void> {
  await run(`DELETE FROM shipping_profiles WHERE id = ?`, [id])
}

export async function assignShippingProfile(variantIds: string[], profileId: string | null): Promise<void> {
  await run(`UPDATE product_variants SET shipping_profile_id = ? WHERE ${isIn('id')}`, [profileId, JSON.stringify(variantIds)])
}
