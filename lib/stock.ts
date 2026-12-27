type Stock = { inventory_quantity: number | null; inventory_policy: string | null }

/** "continue" (Allow backorder in the admin) keeps selling at zero. */
export function isInStock({ inventory_quantity, inventory_policy }: Stock): boolean {
  return inventory_policy === 'continue' || (inventory_quantity ?? 0) > 0
}
