import { revalidatePath, revalidateTag, updateTag } from 'next/cache'

/** The storefront is cached, so call this from admin actions after changes shoppers can see. */
export function revalidateStorefront() {
  updateTag('shop') // the shop page's product lists (lib/shop-products.ts)
  revalidatePath('/', 'layout')
}

/** The same for API routes, where Next.js doesn't allow updateTag. */
export function revalidateStorefrontFromRoute() {
  revalidateTag('shop', { expire: 0 })
  revalidatePath('/', 'layout')
}
