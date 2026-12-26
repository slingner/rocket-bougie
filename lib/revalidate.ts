import { revalidatePath, updateTag } from 'next/cache'

/** The storefront is cached, so call this from admin actions after changes shoppers can see. */
export function revalidateStorefront() {
  updateTag('shop') // the shop page's product lists (lib/shop-products.ts)
  revalidatePath('/', 'layout')
}
