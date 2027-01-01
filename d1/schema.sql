-- Rocket Boogie's database on Cloudflare D1 (SQLite), translated from Supabase:
--   ids            -> TEXT (same values; new ones come from crypto.randomUUID() in code)
--   lists and JSON -> TEXT holding JSON
--   true/false     -> INTEGER 1/0
--   money          -> REAL
--   dates          -> TEXT, ISO 8601 in UTC
--
-- D1 has no row-level security. Only server code can reach it, so the rules about who can
-- see what live in lib/db/.

CREATE TABLE products (
  id TEXT PRIMARY KEY,
  handle TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT,
  vendor TEXT NOT NULL DEFAULT 'Rocket Boogie Co.',
  product_type TEXT,
  tags TEXT NOT NULL DEFAULT '[]',
  fulfillment_service TEXT NOT NULL DEFAULT 'manual',
  seo_title TEXT,
  seo_description TEXT,
  hidden INTEGER NOT NULL DEFAULT 0,
  video_url TEXT,
  thumbnail_image_id TEXT REFERENCES product_images(id) ON DELETE SET NULL,
  faire_product_id TEXT,
  etsy_listing_id TEXT UNIQUE,
  etsy_paused INTEGER NOT NULL DEFAULT 0,
  etsy_stock_problem TEXT,
  etsy_photo_problem TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX products_visible_created_at_idx ON products (created_at DESC) WHERE hidden = 0;
CREATE INDEX products_faire_product_id_idx ON products (faire_product_id);

CREATE TABLE product_images (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 1,
  alt_text TEXT,
  synced_to_faire INTEGER NOT NULL DEFAULT 0,
  faire_image_id TEXT,
  etsy_image_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX product_images_product_id_position_idx ON product_images (product_id, position);

CREATE TABLE shipping_profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  base_price REAL NOT NULL,
  additional_price REAL NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  pounds REAL,
  length_in REAL,
  width_in REAL,
  height_in REAL,
  parcel_type TEXT NOT NULL DEFAULT 'LGENV',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE product_variants (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku TEXT,
  option1_name TEXT,
  option1_value TEXT,
  option2_name TEXT,
  option2_value TEXT,
  option3_name TEXT,
  option3_value TEXT,
  price REAL NOT NULL,
  compare_at_price REAL,
  wholesale_price REAL,
  retail_price REAL,
  inventory_quantity INTEGER NOT NULL DEFAULT 0,
  inventory_policy TEXT NOT NULL DEFAULT 'deny',
  requires_shipping INTEGER DEFAULT 1,
  taxable INTEGER DEFAULT 1,
  weight_value REAL,
  weight_unit TEXT DEFAULT 'lb',
  variant_image_url TEXT,
  image_id TEXT REFERENCES product_images(id) ON DELETE SET NULL,
  shipping_profile_id TEXT REFERENCES shipping_profiles(id) ON DELETE SET NULL,
  printify_variant_id TEXT,
  faire_variant_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX product_variants_product_id_idx ON product_variants (product_id);
CREATE INDEX product_variants_image_id_idx ON product_variants (image_id);
CREATE INDEX product_variants_faire_variant_id_idx ON product_variants (faire_variant_id);

CREATE TABLE collections (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  sort_order INTEGER DEFAULT 0,
  tags TEXT NOT NULL DEFAULT '[]',
  thumbnail_url TEXT,
  title_uppercase INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE customers (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE, -- always lowercase
  first_name TEXT,
  last_name TEXT,
  phone TEXT,
  accepts_marketing INTEGER NOT NULL DEFAULT 0,
  google_sub TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Sign-in tokens are stored hashed, so nothing in here can be used to sign in
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX sessions_customer_id_idx ON sessions (customer_id);
CREATE INDEX sessions_expires_at_idx ON sessions (expires_at);

CREATE TABLE login_tokens (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX login_tokens_email_idx ON login_tokens (email, created_at);
CREATE INDEX login_tokens_expires_at_idx ON login_tokens (expires_at);

CREATE TABLE saved_for_later (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  variant_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  handle TEXT NOT NULL,
  title TEXT NOT NULL,
  variant_title TEXT,
  price REAL NOT NULL,
  image_url TEXT,
  tags TEXT NOT NULL DEFAULT '[]',
  saved_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (customer_id, variant_id)
);

CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  order_number INTEGER NOT NULL UNIQUE,
  customer_id TEXT REFERENCES customers(id),
  email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  fulfillment_status TEXT DEFAULT 'unfulfilled',
  stock_status TEXT, -- 'taken' once its items are off the stock count, 'returned' if they're put back
  stripe_payment_intent_id TEXT UNIQUE,
  stripe_checkout_session_id TEXT UNIQUE,
  subtotal REAL NOT NULL,
  shipping_total REAL NOT NULL DEFAULT 0,
  tax_total REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL,
  shipping_name TEXT,
  shipping_address1 TEXT,
  shipping_address2 TEXT,
  shipping_city TEXT,
  shipping_state TEXT,
  shipping_zip TEXT,
  shipping_country TEXT DEFAULT 'US',
  tracking_number TEXT,
  tracking_url TEXT,
  label_url TEXT,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX orders_customer_id_idx ON orders (customer_id);
CREATE INDEX orders_email_idx ON orders (email);
CREATE INDEX orders_created_at_idx ON orders (created_at);

CREATE TABLE order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  -- Empty for products that no longer exist. The title and price are kept here
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  variant_id TEXT REFERENCES product_variants(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  variant_title TEXT,
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL,
  total_price REAL NOT NULL,
  image_url TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX order_items_order_id_idx ON order_items (order_id);
CREATE INDEX order_items_product_id_idx ON order_items (product_id);
CREATE INDEX order_items_variant_id_idx ON order_items (variant_id);

CREATE TABLE etsy_orders (
  receipt_id TEXT PRIMARY KEY,
  status TEXT NOT NULL CHECK (status IN ('taken', 'returned')),
  items TEXT NOT NULL, -- JSON: [{ variant_id, quantity }]
  unmatched TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE reviews (
  id TEXT PRIMARY KEY,
  product_id TEXT REFERENCES products(id) ON DELETE CASCADE,
  order_item_id TEXT REFERENCES order_items(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL DEFAULT '',
  customer_email TEXT NOT NULL DEFAULT '',
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  body TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  review_token TEXT NOT NULL UNIQUE,
  token_used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX reviews_product_id_status_idx ON reviews (product_id, status);
CREATE INDEX reviews_order_item_id_idx ON reviews (order_item_id);

CREATE TABLE discount_codes (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL DEFAULT 'percentage',
  value REAL NOT NULL,
  min_order_amount REAL,
  usage_limit INTEGER,
  usage_count INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  first_time_only INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'admin',
  stripe_coupon_id TEXT,
  stripe_promotion_code_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE discount_rules (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  applies_to_tag TEXT,
  type TEXT NOT NULL,
  bundle_qty INTEGER,
  bundle_price REAL,
  buy_qty INTEGER,
  get_qty INTEGER,
  percent_off REAL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE newsletter_subscribers (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE, -- always lowercase
  name TEXT,
  status TEXT NOT NULL DEFAULT 'subscribed' CHECK (status IN ('subscribed', 'unsubscribed')),
  unsubscribe_token TEXT NOT NULL UNIQUE,
  source TEXT DEFAULT 'signup_form',
  welcome_discount_code_id TEXT REFERENCES discount_codes(id) ON DELETE SET NULL,
  subscribed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unsubscribed_at TEXT
);
CREATE INDEX newsletter_subscribers_welcome_code_idx ON newsletter_subscribers (welcome_discount_code_id);

-- Links in newsletter confirmation emails. People only become subscribers once they open theirs
CREATE TABLE newsletter_confirmations (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX newsletter_confirmations_email_idx ON newsletter_confirmations (email);

CREATE TABLE newsletter_campaigns (
  id TEXT PRIMARY KEY,
  subject TEXT NOT NULL,
  preview_text TEXT,
  content_html TEXT NOT NULL,
  template_id TEXT NOT NULL DEFAULT 'classic',
  image_url TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent')),
  sent_at TEXT,
  recipient_count INTEGER,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Private settings such as the Etsy sign-in. Never send these to the browser
CREATE TABLE app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ── Stock ──
-- The database keeps the stock counts itself, so an order's items can only be taken off or put
-- back once, even when Stripe or Etsy sends the same order twice. The code only sets the status
-- (lib/db/stock.ts).

CREATE TRIGGER take_stock AFTER UPDATE OF stock_status ON orders
WHEN OLD.stock_status IS NULL AND NEW.stock_status = 'taken'
BEGIN
  UPDATE product_variants SET inventory_quantity = inventory_quantity
    - (SELECT sum(quantity) FROM order_items WHERE order_id = NEW.id AND variant_id = product_variants.id),
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id IN (SELECT variant_id FROM order_items WHERE order_id = NEW.id);
END;

CREATE TRIGGER return_stock AFTER UPDATE OF stock_status ON orders
WHEN OLD.stock_status = 'taken' AND NEW.stock_status = 'returned'
BEGIN
  UPDATE product_variants SET inventory_quantity = inventory_quantity
    + (SELECT sum(quantity) FROM order_items WHERE order_id = NEW.id AND variant_id = product_variants.id),
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id IN (SELECT variant_id FROM order_items WHERE order_id = NEW.id);
END;

CREATE TRIGGER take_etsy_stock AFTER INSERT ON etsy_orders
WHEN NEW.status = 'taken'
BEGIN
  UPDATE product_variants SET inventory_quantity = inventory_quantity
    - (SELECT sum(json_extract(value, '$.quantity')) FROM json_each(NEW.items)
       WHERE json_extract(value, '$.variant_id') = product_variants.id),
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id IN (SELECT json_extract(value, '$.variant_id') FROM json_each(NEW.items));
END;

CREATE TRIGGER return_etsy_stock AFTER UPDATE OF status ON etsy_orders
WHEN OLD.status = 'taken' AND NEW.status = 'returned'
BEGIN
  UPDATE product_variants SET inventory_quantity = inventory_quantity
    + (SELECT sum(json_extract(value, '$.quantity')) FROM json_each(NEW.items)
       WHERE json_extract(value, '$.variant_id') = product_variants.id),
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id IN (SELECT json_extract(value, '$.variant_id') FROM json_each(NEW.items));
END;
