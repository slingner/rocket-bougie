# Rocket Boogie — Project TODO

## Phase 0: Setup ✅
- [x] Initialize Next.js 14 project (App Router, TypeScript, Tailwind)
- [x] Connect Supabase project
- [x] Connect Stripe account
- [x] Set up Vercel deployment
- [x] Configure environment variables

## Phase 1: Data Migration ✅
- [x] Design Supabase DB schema (products, variants, orders, customers, etc.)
- [x] Write seed script to import Shopify data into Supabase
- [x] 128 products imported (stickers, prints, cards, mini prints — Printify skipped)
- [x] Migrate product images from Shopify CDN to Supabase Storage

## Phase 2: Core Store ✅
- [x] Product listing page with collection/category filtering
- [x] Product detail page with variant selector (size, color, etc.)
- [x] Cart (React Context + localStorage)
- [x] Stripe Checkout integration
- [x] Order confirmation page
- [x] Fix: cart not clearing after checkout (ClearCart timing bug — now waits for isReady)

## Phase 3: Customer Accounts ✅
- [x] Register / Login via Supabase Auth
- [x] Google OAuth sign-in (auto-links existing email/password accounts)
- [x] Order history page
- [x] Email confirmation flow
- [x] Order status tracking (customer-facing, shows fulfillment status + tracking number)

## Phase 4: Storefront Polish ✅
- [x] Homepage with hero, collections, featured products
- [x] About page
- [x] Contact page (form → Resend → hello@rocketboogie.com, reply-to set to sender)
- [x] Contact form spam protection (honeypot field, minimum fill time, gibberish filter)
- [x] Nav with dropdowns (desktop + mobile)
- [x] Nav dropdown links vertically aligned with regular links
- [x] Footer
- [x] Logo image in nav
- [x] Favicon + Apple touch icon
- [x] Collection cards with real product images
- [x] Wholesale page (Faire embed)
- [x] Wholesale link in the header menu, which is now called More and opens under its button
- [x] Wholesale page redesign with direct ordering and Faire (order terms are in `lib/wholesale-terms.ts`)
- [x] Wholesale catalog PDF at `/wholesale/catalog.pdf`, made from products that have a wholesale price and shown on the wholesale page
- [x] Etsy Shop link corrected to RocketBoogieCo shop

## Phase 5: Transactional Emails ✅
- [x] Order confirmation email (triggered by Stripe webhook on successful payment)
- [x] Shipping notification email (triggered when admin marks order as fulfilled)
- [x] New order email to the shop owner (ADMIN_EMAIL), sent from the Stripe webhook
- [x] Daily reminder email listing paid orders not marked fulfilled after 2 days (`/api/cron/unshipped-orders`)
- [x] "Email the customer" checkbox on the order page (on by default) to mark fulfilled without sending the shipping and review emails
- [x] Editable package (weight, size, envelope or box, saved sizes) on the order page before getting label rates; the label is bought with exactly the package that was quoted

## Phase 6: Admin Panel ✅ (mostly — see notes)
- [x] Protected admin routes (ADMIN_EMAIL env var + middleware)
- [x] Order dashboard — view all orders, update status, add tracking numbers
- [x] Product list — view all products, toggle published/unpublished
- [x] Bulk edit on the product list: hide, show, add or remove a tag, change type, set price, delete, across every page of a filter
- [x] Product editor — edit title, description, tags, SEO, variants
- [x] Add new product
- [x] Inventory management (bulk-edit stock quantities per variant)
- [x] Image upload to Supabase Storage (currently URL-based only)
- [x] Discount code management (Stripe Promotion Codes, first-time customer support)
- [x] Basic analytics (revenue, orders over time, top products)
- [x] Customer list
- [x] Reviews dashboard (view, approve/reject customer reviews)
- **Note:** Set `ADMIN_EMAIL` in `.env.local` to your email to unlock the admin panel

## Phase 7: SEO ✅
- [x] JSON-LD Product schema (price, availability, brand — enables rich snippets in Google)
- [x] Open Graph + Twitter card tags on product pages (images in social/Pinterest previews)
- [x] Sitemap at `/sitemap.xml` (all 128 published products + shop + home)
- [x] `metadataBase` set in root layout for correct canonical URL resolution

## Phase 8: Storefront Polish ✅
- [x] Sticker product videos migrated from Shopify CDN — downloaded, compressed (~70% smaller), uploaded to Supabase Storage
- [x] Product gallery supports video as first media item (autoplay, muted, loop) with thumbnail strip
- [x] Mini Prints & Postcards separated from Prints across nav, shop filters, and homepage section
- [x] Homepage collection cards fixed (tag case mismatch — California, Food, Pets were broken)
- [x] Admin order rows fully clickable (padding moved onto Link elements, all 6 cells covered)
- [x] Admin order detail loading skeleton (instant feedback instead of blank wait)

## Phase 9: Reviews ✅
- [x] Post-purchase review request email (sent automatically after order is fulfilled)
- [x] Customer review submission page with star rating + comment
- [x] Reviews stored in Supabase with approval workflow
- [x] Star ratings displayed on product detail pages
- [x] Admin review management (approve / reject)

## Phase 10: Accessibility ✅
- [x] Skip-to-content link (hidden until keyboard focused, fixed CSS to use transform instead of top: -100%)
- [x] Visible focus rings for keyboard users (`:focus-visible` only, suppressed for mouse)
- [x] Accessibility statement page at `/accessibility`
- [x] Nav dropdown: `aria-haspopup` + `aria-expanded` on trigger buttons
- [x] Nav dropdowns keyboard accessible (open/close on focus/blur)
 
## Pre-Launch Checklist ✅
- [x] Admin panel functional for order management
- [x] Transactional emails built (confirmation + shipping) — verified end-to-end in production
- [x] Sitemap generation
- [x] Privacy policy + Terms of Service pages
- [x] SEO: product URLs match Shopify (`/products/{handle}`) — no redirects needed
- [x] Mobile responsiveness audit (product grid 2-col on phones, touch targets, nav menu polish)
- [x] Test a real order end-to-end in production (place order → confirmation email → fulfill → shipping email)
- [x] Verify Stripe webhooks firing in production — webhook URL must use `https://www.rocketboogie.com/api/webhooks/stripe` (www is canonical)
- [x] Resend domain verified, emails sending from `orders@rocketboogie.com` and `hello@rocketboogie.com`

## Launch Notes
- Live Stripe keys active in Vercel
- `NEXT_PUBLIC_SITE_URL` set to `https://www.rocketboogie.com`
- Volume deal discounts use dynamically created Stripe coupons (negative line items rejected in live mode)
- Google OAuth configured for both `rocketboogie.com` and `www.rocketboogie.com`
- `rocketboogieco.com` redirects to `rocketboogie.com` via Vercel

## Temporary / Pending
- [x] Re-enable Next.js image optimization on ProductCard
- [x] Restore `sizes` on ProductCard (lost in the March quota workaround) so cards stop downloading oversized images, and serve the logo and rocket as pre-sized files that skip the optimizer
- [x] Fix blurry photos in the header dropdown menus (they were sized for the panel width, not the taller size they are drawn at)
- [ ] Check Vercel image cache reads about a week after the `sizes` fix deploys (vercel.com/dashboard/usage)

## Move to Cloudflare
Moving off Vercel and Supabase, the same way Color in Film did.
- [x] Add rocketboogie.com to Cloudflare with its DNS records and switch the nameservers (the site itself is still on Vercel)
- [x] Use a visible product's photo for Mini Prints in the header dropdown, since hidden products aren't being moved
- [x] Copy photos and videos to Cloudflare storage (`rocketboogie-media`). Only what visible products use, not hidden products, old replaced photos or Sticker Club
- [x] Make the smaller photo sizes (320, 640, 960, 1440 and 2000 wide, plus JPEGs for emails) and change the site to use them
- [x] Set up `uploads.rocketboogie.com`, which saves photos and videos added in the admin and makes their smaller sizes (`workers/photo-uploads`)
- [x] Give the Food & Friends collection the Dim Sum Crew Print photo, since it used a hidden product's photo
- [x] Switch the live site to the Cloudflare photos
- [x] Write the new code: D1 database, Google and emailed-link sign-in, Cloudflare Access for the admin, saved pages, daily jobs and the wholesale PDF. Every public page matched the live site when compared
- [x] Put it on a test address, `rocketboogie.colourinfilm.workers.dev`, with only the shop's products. Every public page matches the live site, pages come from Cloudflare's saved copies, and a fresh page takes 20 to 300 ms of processing
- [x] Copy the private keys from Vercel to the `rocketboogie` Worker. Checkout on the test address opens Stripe with the live keys
- [x] Try signing in with Google and with an emailed link on the test address. The email went to spam there, most likely because its button points at workers.dev, so check it again first thing after going live
- [x] Practice the full copy with customers, orders, subscribers and codes. Every total matched
- [x] Give Cloudflare's GitHub app access to this repository, so a push starts a build
- [x] Delete a photo's or video's files when it's deleted in the admin, show the product's next photo wherever it was used (orders, collections, emails), and give a duplicated product its own copies. Off on the test address, which shares its storage with the live site
- [x] Get the switch ready: the last two keys are on the Worker, Cloudflare Access also covers `www.rocketboogie.com/admin`, and rocketboogie.com redirects to www. The Access and redirect settings do nothing until the domain points at the Worker
- [x] Run a pretend paid order through the Stripe webhook on a private copy. The order, stock and both emails came out right, and a repeat was ignored
- [x] Go live (December 31, 2026). Every total matched after the last copy, no orders came in on the old site during the move, and every page, the redirects, checkout and both webhooks answered from Cloudflare
- [x] Send rocketboogieco.com to the shop from Cloudflare. It used to show an old copy of the shop from another Vercel account
- To go back to Vercel: put the Vercel records back (www is a CNAME to `78a135715fc522d6.vercel-dns-017.com`, rocketboogie.com has A records for `64.29.17.1` and `216.198.79.1`, all DNS only), unpause the Vercel project, turn the daily jobs off, and copy any new orders over
- [x] Pause the Vercel project and copy over the 6 signups that reached the old site after the switch
- [x] Put the "Check your email" and "Finish signing in" pages and the sign-in email on a sky blue card with a stamp (`components/LetterCard.tsx`, `emails/sign-in-link.ts`)
- [x] Stop bots from using the newsletter, contact and sign-in forms (Cloudflare Turnstile), and only add someone to the newsletter after they confirm from an email. Bots had signed up about 40 strangers a day since December 20
- [x] Send orders, sign-in links and other emails people are waiting for through Cloudflare, with Resend as the backup. Newsletters, welcome codes, cart reminders and review requests go through Resend, because Cloudflare's email service isn't for marketing
- [x] Send those emails from orders@mail.rocketboogie.com. Gmail puts everything from rocketboogie.com itself in spam since the bot signups, and the same email from the subdomain reached the inbox
- [ ] Newsletters, welcome codes, cart reminders and review requests still come from rocketboogie.com, so Gmail may put them in spam. Give them their own subdomain in Resend
- [x] Give every email a plain text version, which helps keep it out of spam
- [ ] Scott to try: Google sign-in, adding a photo, and one small real order to refund
- [ ] After it's live:
  - Get this branch into `main`, and have Cloudflare build from `main`
  - Delete `scripts/move-database.mjs`, the `move-database` function on Supabase, and the Supabase address in `lib/image-url.ts` (keep it working for old emails, see `worker.ts`)
  - Take the test address out of Google's redirect addresses
  - Delete or rewrite the scripts that read from Supabase, then remove its package
  - Remove the hidden products from `lib/old-product-addresses.ts`
  - Delete the two `_vercel` DNS records, then close Vercel and Supabase

## Post-Launch Performance & Security
- [x] Submit sitemap in Google Search Console (`https://www.rocketboogie.com/sitemap.xml`)
- [ ] Add rocketboogie.com as a property in Google Search Console
- [x] Set up Google Analytics (GA4, G-DKDW7565RT) — tracking live in production
- [ ] Check all product images and videos load correctly (Supabase Storage)
- [ ] Add Supabase Storage CORS/referrer restrictions — allow only rocketboogie.com and Vercel preview domains to prevent hotlinking from other sites
- [ ] Cancel Shopify subscription once confirmed working
- [ ] Test fulfill an order in admin → confirm shipping email sends

## Phase 11: Faire Integration ✅ (in progress)
- [x] Create Faire draft from admin product page, with a box to write the short description
- [x] Sync product name, description, images to Faire via API
- [x] Wholesale + retail price fields on variants, sent to Faire on draft creation
- [x] Faire admin page laid out like the Etsy one: link or import products, copy title, description and prices either way, and send missing photos. Stock is left out on purpose so stores can order as much as they like
- [x] Move Faire syncing off the products list and product editor
- [x] Nightly check for photos that were removed from Faire (it doesn't send anything)
- [ ] Try the Faire admin page against the real Faire account
- [ ] Sync Faire orders into orders dashboard


## Phase 12: Etsy Integration (in progress)
- [x] Connect Etsy API (OAuth 2.0 — Etsy v3 API)
- [x] Create draft Etsy listings from the admin product page, with options, stock, photos and video
- [x] Put Etsy drafts in the shop section that matches the product type
- [x] Add, replace and remove product videos in the admin
- [x] Import Etsy listings, link them to products, and copy a chosen mix of title, description and prices either way
- [x] Keep stock in sync with Etsy: website count sent to linked listings, Etsy sales lower the website count, plus a daily check
- [x] Audit against Etsy's API docs (Dec 2026)
- [x] List site products that aren't linked to Etsy on the Etsy admin page
- [x] Run the three Etsy migrations in Supabase (`20260325000000`, `20261226000000`, `20261226000001`)
- [ ] Set the `ETSY_*` variables in Vercel, connect the shop, and test one draft against the real Etsy account
- [ ] Turn on Etsy stock sync: run `20261228000000`, set `ETSY_WEBHOOK_SECRET`, reconnect Etsy, then use the button on the Etsy admin page
- [x] Copy missing photos from the site to Etsy (one way), and link framed photos to the framed option
- [ ] Turn on Etsy photo sync with the button on the Etsy admin page
- [ ] Pull Etsy orders into orders dashboard (they only change stock counts for now)
- [ ] Show Etsy sync status on product list (like Faire column)

## Phase 14: GA4 Admin Integration
- [ ] Set up Google Cloud service account + enable GA4 Data API
- [ ] Pull pageviews, sessions, top pages, traffic sources into admin analytics page
- [ ] Display alongside existing revenue/order stats
- **Note:** Wait until GA4 has accumulated real traffic data (give it 1–2 weeks) before building this

## Phase 13: Abandoned Cart Recovery (via Stripe) ✅
- [x] Add `after_expiration.recovery`, `consent_collection.promotions: 'auto'`, and `expires_at` (1hr) to Checkout Session
- [x] Handle `checkout.session.expired` webhook — check consent, look up cart items, send recovery email
- [x] Recovery email template — product thumbnails, item list, CTA button, optional discount code
- [x] Set `ABANDONED_CART_DISCOUNT_CODE` env var to include a promo code in recovery emails

## Phase 15: Seasonal Homepage Banners ✅ (replaced by the seasonal room banner below)
- [x] `seasonal_banners` DB table — date ranges, hero overrides, feature section fields, priority, active toggle
- [x] `getActiveBanner()` — checks today's date server-side on every homepage load, no cron needed
- [x] Dynamic hero — headline, subtext, CTA label + URL swap automatically when a banner is active
- [x] Seasonal feature section — full-width editorial split (text left, image right) between Collections and New Arrivals, only shows when banner has a headline set
- [x] 8 pre-seeded banners: Valentine's Day, Spring, Mother's Day, Summer, Halloween, Thanksgiving, Christmas, New Year
- [x] All banners pre-filled with relevant product images from the catalog
- [x] `/admin/homepage` — manage all banners, "Active now" badge on current one, inline create/edit form
- [x] Banner image picker uses product autocomplete (search → browse photos → click to select), same pattern as Collections admin
- [x] Upload from computer option on image picker (drag & drop or click to browse, uploads to `site/banners/` in Supabase Storage)
- [x] 8 matching seasonal collections created (valentines, mothers-day, spring, summer, halloween, thanksgiving, christmas, new-year) — hidden by default until populated
- [x] `hidden` field on collections — filters from storefront, nav, and shop page; toggle in admin
- [x] Banner editor shows "Manage collection →" and "Preview in store ↗" links when a collection URL is set

### Seasonal room banner (copied from Color In Film)
- [x] Automatic holiday/season calendar (`lib/seasonal-calendar.ts`) — 8 holidays + 4 seasons, covers every day of the year, flips at midnight Pacific
- [x] 12 room photos with empty frames (`public/banner-*.webp`), frame positions in `lib/banner-backgrounds.ts`
- [x] `SeasonalBanner` at the top of the homepage — print fills an 11x14 frame, with its name and how it was made beside it, rotates when there's more than one, "order by" date before gift holidays
- [x] Art picked from the product feed for every holiday/season (prints only, flat art scans, 1–3 per banner)
- [x] Removed the old admin-edited seasonal hero swap + feature section and `/admin/homepage` — the room banner replaces them
- [x] 5 illustrated collection banners (`lib/collection-banners.ts`, pictures in `public/collections/`) — take turns with the season's own banner every 3 days when no holiday is on; skipped if any of their prints is hidden
- [x] 11 illustrated banners for stickers, cards and prints (`lib/product-banners.ts`, pictures in `public/banners/`) — Lunar New Year, Valentine's Day, Mother's Day, AAPI Heritage Month, Father's Day, the Mid-Autumn Festival, spring and summer use one in place of the room; the San Francisco pack, White Rabbit, River Otters and the cable car take turns with the collection banners
- [x] Old product addresses forward to the product's current one (`lib/old-product-addresses.ts`)
- [x] Seven products with the wrong address renamed (`20261222000000_fix_product_addresses.sql`, already run)
- [x] Every holiday and season banner has its own headline tied to the occasion, with the art's name on the line below
- [ ] Add lunar holiday dates after 2040 (`LUNAR_DATES` in `lib/seasonal-calendar.ts`)
- [x] Reviews and Our Story at the bottom of the homepage redesigned to match the illustrated banners (pictures in `public/homepage/`)
- [x] Reviews made smaller and simpler: speech bubbles on the plain page background, no sticker characters
- [x] "Shop by collection" button over the homepage banner when it hides everything below it (`components/ScrollHint.tsx`)
- [x] Colorful deal strips on the Stickers, Sticker Packs, Prints, Mini Prints and Greeting Cards pages, with cutouts of real products (`components/DealBanner.tsx`, pictures in `public/deals`)
- [x] Volume deals can target one size of unframed print with a tag like `8x10-print`; the Prints and Greeting Cards strips show only while their deals are on
- [x] Removed the old sticker photo hero, so the banner leads straight into the collections
- [ ] Drop the now-unused `seasonal_banners` and `homepage_settings` tables

## Phase 16: Pinterest Conversion Tracking
- [x] Pinterest Tag (ID 2612684174498) on every page, page visit on each navigation
- [x] `addtocart` event when an item is added to the cart
- [x] `checkout` event on the order confirmation page (browser)
- [x] `checkout` event from the Stripe webhook via Conversions API (server), same event ID so Pinterest counts it once
- [x] `PINTEREST_CAPI_TOKEN` added in Vercel
- [x] Product catalog feed at `/feeds/pinterest.csv` (one row per variant, live from Supabase)
- [ ] Add the feed URL as a catalog data source in Pinterest
- [ ] After deploy: confirm events show up in Pinterest Ads → Conversions, and that Verified Merchant status is restored

## Site Audit (Dec 2026)
### Fixed
- [x] Admin server actions now check the admin login themselves. The public `/unsubscribe` page bundled every newsletter admin action (list subscribers, send campaign, etc.), so they could be called without logging in
- [x] `/api/admin/sticker-club/coupon` now requires the admin login
- [x] Migration: `shipping_profiles` is read-only for the public (old policy let anyone with the publishable key edit or delete rates)
- [x] Removed a duplicate `20260308000001` migration file
- [x] Product pages now have their own SEO title, description, canonical URL and Open Graph image (metadata query was failing on an ambiguous product_images relationship)
- [x] Homepage, product pages and sitemap are cached and refresh hourly, or right away after an admin change; a database outage keeps the last good page up
- [x] Stripe webhook: reads shipping address and subscription period from where newer Stripe API versions put them, uses the shipping name for ship-to, and handles duplicate/retried events without duplicate or stuck orders
- [x] Checkout rejects zero, negative, or fractional quantities
- [x] Fixed conditional React hooks in the variant image assigner
- [x] Product JSON-LD escapes `<`
- [x] Newsletter unsubscribe links work again (page read the token wrong, so every link said "No unsubscribe token provided")
- [x] Storefront actions moved to `lib/discount-actions.ts` and `lib/newsletter-actions.ts`, so no admin actions are bundled into public pages
- [x] Admin changes to products, variants, images, inventory, tags and reviews refresh the cached storefront pages immediately
- [x] Shop page product lists, search and suggestions are cached (`lib/shop-products.ts`)
- [x] Sorting the shop by price sorts every product, not only the first 24
- [x] The product magnifier loads a 1920px image on hover instead of the full original on every product page view
- [x] Admin thumbnails, order pages, emails and share images use small versions instead of the originals (`lib/image-url.ts`)
- [x] Newsletter photo picker finds photos again (its query was ambiguous, so it always came back empty), and photos in newsletters link to small versions
- [x] Product cards and footer links no longer load their pages ahead of a click
- [x] Shipping page and FAQ say we ship within the U.S. only, matching checkout
- [x] FAQ page redesigned in the shop colors, and every answer checked and rewritten
- [x] About page redesigned as color cards that each pair our story with a photo or painting
- [x] Events page redesigned with the booth photo beside our next event, and past events listed by year with where each one was
- [x] Add the past events we went to (`EVENTS` in `app/events/page.tsx`)
- [x] Sticker packs moved to the top of the Stickers page, and the old Sticker Packs link goes there
- [x] Took emojis out of the store, admin and emails; arrows and the footer heart are drawn icons now (`components/Icons.tsx`), so phones cannot turn them into emojis

### To do / decide
- [x] Apply `supabase/migrations/20261211000000_shipping_profiles_read_only.sql` to the live database
- [ ] Check the Stripe webhook endpoint's API version in the Stripe dashboard, and confirm recent orders have shipping addresses
- [x] Track stock on the website: orders lower the count, checkout blocks anything sold out, and a cancelled order can put its items back (`20261227000000_track_stock.sql`)
- [ ] Newsletter signup creates a new Stripe coupon for every new email with no rate limit, and re-subscribes emails that had unsubscribed
- [ ] Guest-order linking in `/auth/callback` updates `orders` with the user's client; no migration grants users UPDATE on orders, so this likely does nothing (read access by email still works)
- [ ] Migration files are out of sync with the live database (e.g. `hidden` columns and `discount_codes` / `discount_rules` tables aren't in any migration)
- [ ] Rename `middleware.ts` to `proxy.ts` (Next.js 16 naming)
- [ ] Unsubscribe happens on page load (GET). Some email security scanners open links automatically, which could unsubscribe people by accident; a confirm button would prevent that
