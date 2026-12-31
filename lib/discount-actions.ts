'use server'

// Discount actions used by the public cart page. Kept out of
// app/admin/actions.ts so public pages don't bundle the admin actions.

import { findDiscountCode, listDiscountRules } from '@/lib/db/discounts'

export async function getActiveDiscountRules() {
  return listDiscountRules({ activeOnly: true })
}

// Public: callable from cart page to validate a code before checkout
export async function validateDiscountCode(
  code: string,
  subtotal: number
): Promise<{
  valid: true
  firstTimeOnly: boolean
  id: string
  type: 'percentage' | 'fixed'
  value: number
  discountAmount: number
  stripePromotionCodeId: string
} | { valid: false; error: string }> {
  const data = await findDiscountCode(code)

  if (!data) return { valid: false, error: 'Invalid code' }
  if (!data.active) return { valid: false, error: 'This code is no longer active' }
  if (data.expires_at && new Date(data.expires_at) < new Date()) {
    return { valid: false, error: 'This code has expired' }
  }
  if (data.usage_limit !== null && data.usage_count >= data.usage_limit) {
    return { valid: false, error: 'This code has reached its usage limit' }
  }
  if (data.min_order_amount !== null && subtotal < data.min_order_amount) {
    return { valid: false, error: `Minimum order of $${data.min_order_amount.toFixed(2)} required` }
  }

  const discountAmount = data.type === 'percentage'
    ? Math.min(subtotal, Math.round(subtotal * data.value) / 100)
    : Math.min(subtotal, data.value)

  return {
    valid: true,
    firstTimeOnly: data.first_time_only,
    id: data.id,
    type: data.type,
    value: data.value,
    discountAmount: Math.round(discountAmount * 100) / 100,
    stripePromotionCodeId: data.stripe_promotion_code_id,
  }
}
