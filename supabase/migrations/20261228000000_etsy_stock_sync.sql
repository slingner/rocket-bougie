-- Etsy sales now lower the website's stock count, and a cancelled Etsy order puts it back.
-- Running this again is safe.

-- One row for each Etsy order that has been handled, so none is ever counted twice.
-- `items` lists what was taken from stock. `unmatched` describes anything that couldn't be.
create table if not exists etsy_orders (
  receipt_id text primary key,
  status text not null check (status in ('taken', 'returned')),
  items jsonb not null,
  unmatched text,
  created_at timestamptz not null default now()
);
-- No policies, so only the server can read or change it
alter table etsy_orders enable row level security;
revoke all on etsy_orders from anon, authenticated;
grant select, insert, update on etsy_orders to service_role;

-- What the last stock update to this product's Etsy listing ran into, if anything
alter table products add column if not exists etsy_stock_problem text;
-- True while the site has hidden the Etsy listing because everything in it is sold out
alter table products add column if not exists etsy_paused boolean not null default false;

-- Lower the stock for an Etsy order. Returns false, and changes nothing, if it was already handled.
create or replace function take_stock_for_etsy_order(p_receipt_id text, p_items jsonb, p_unmatched text)
returns boolean
language plpgsql set search_path = public as $$
begin
  insert into etsy_orders (receipt_id, status, items, unmatched)
  values (p_receipt_id, 'taken', p_items, p_unmatched)
  on conflict do nothing;
  if not found then return false; end if;

  update product_variants v
  set inventory_quantity = v.inventory_quantity - i.quantity, updated_at = now()
  from (
    select variant_id, sum(quantity)::int as quantity
    from jsonb_to_recordset(p_items) as x(variant_id uuid, quantity int) group by variant_id
  ) i
  where v.id = i.variant_id;
  return true;
end $$;

-- Put a cancelled Etsy order's items back. Returns false if there was nothing to put back.
create or replace function return_etsy_order_to_stock(p_receipt_id text) returns boolean
language plpgsql set search_path = public as $$
begin
  update etsy_orders set status = 'returned' where receipt_id = p_receipt_id and status = 'taken';
  if not found then return false; end if;

  update product_variants v
  set inventory_quantity = v.inventory_quantity + i.quantity, updated_at = now()
  from (
    select x.variant_id, sum(x.quantity)::int as quantity
    from etsy_orders o, jsonb_to_recordset(o.items) as x(variant_id uuid, quantity int)
    where o.receipt_id = p_receipt_id group by x.variant_id
  ) i
  where v.id = i.variant_id;
  return true;
end $$;

-- Only the server may call them
revoke execute on function take_stock_for_etsy_order(text, jsonb, text) from public, anon, authenticated;
revoke execute on function return_etsy_order_to_stock(text) from public, anon, authenticated;
grant execute on function take_stock_for_etsy_order(text, jsonb, text) to service_role;
grant execute on function return_etsy_order_to_stock(text) to service_role;
