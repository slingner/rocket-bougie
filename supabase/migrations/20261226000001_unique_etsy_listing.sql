-- One product per Etsy listing. If this fails, two products are linked to the same
-- listing. Unlink one of them on its admin page, then run it again.
create unique index if not exists products_etsy_listing_id_key on products (etsy_listing_id);
