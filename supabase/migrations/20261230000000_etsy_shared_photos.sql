-- Etsy can use one photo on several listings, so products here can share a photo id too.
-- Running this again is safe.
drop index if exists product_images_etsy_image_id_key;
