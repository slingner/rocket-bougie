// Discount codes and the automatic deals.

import { all, first, insertRow, run } from './client'
import type { DiscountRule } from '@/lib/discounts'

export type DiscountCode = {
  id: string
  code: string
  type: 'percentage' | 'fixed'
  value: number
  min_order_amount: number | null
  usage_limit: number | null
  usage_count: number
  expires_at: string | null
  active: boolean
  first_time_only: boolean
  source: string
  stripe_coupon_id: string | null
  stripe_promotion_code_id: string
  created_at: string
}

type CodeRow = Omit<DiscountCode, 'active' | 'first_time_only'> & { active: number; first_time_only: number }
const toCode = (row: CodeRow): DiscountCode => ({ ...row, active: !!row.active, first_time_only: !!row.first_time_only })

/** Find a code the way a shopper typed it. */
export async function findDiscountCode(code: string): Promise<DiscountCode | null> {
  const row = await first<CodeRow>(`SELECT * FROM discount_codes WHERE code = ?`, [code.trim().toUpperCase()])
  return row && toCode(row)
}

export async function getDiscountCode(id: string): Promise<DiscountCode | null> {
  const row = await first<CodeRow>(`SELECT * FROM discount_codes WHERE id = ?`, [id])
  return row && toCode(row)
}

export async function listDiscountCodes(): Promise<DiscountCode[]> {
  return (await all<CodeRow>(`SELECT * FROM discount_codes ORDER BY created_at DESC`)).map(toCode)
}

/** Save a new code. Returns its id. */
export async function addDiscountCode(
  code: Pick<DiscountCode, 'code' | 'type' | 'value' | 'stripe_coupon_id' | 'stripe_promotion_code_id'> & Partial<DiscountCode>
): Promise<string> {
  const id = crypto.randomUUID()
  await insertRow('discount_codes', { ...code, id })
  return id
}

export async function countDiscountUse(id: string): Promise<void> {
  await run(`UPDATE discount_codes SET usage_count = usage_count + 1 WHERE id = ?`, [id])
}

export async function listDiscountRules({ activeOnly = false } = {}): Promise<DiscountRule[]> {
  const rows = await all<Omit<DiscountRule, 'active'> & { active: number }>(
    `SELECT * FROM discount_rules ${activeOnly ? 'WHERE active = 1' : ''} ORDER BY sort_order, rowid`
  )
  return rows.map(row => ({ ...row, active: !!row.active }))
}
