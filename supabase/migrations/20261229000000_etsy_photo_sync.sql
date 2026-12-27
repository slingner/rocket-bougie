-- Remembers which photo on Etsy is the same as each photo here, so none is copied twice.
-- Running this again is safe.

-- The matching photo's id on Etsy, or 'pending' while it's being uploaded
alter table product_images add column if not exists etsy_image_id text;
create unique index if not exists product_images_etsy_image_id_key
  on product_images (etsy_image_id) where etsy_image_id <> 'pending';

-- What the last photo check of this product ran into, if anything
alter table products add column if not exists etsy_photo_problem text;
