-- Website orders now lower the stock count, and a cancelled order can put it back.
-- Running this again is safe.

-- 'taken' once an order has lowered the stock, 'returned' once it has been put back.
-- Empty for orders placed before stock was tracked.
alter table orders add column if not exists stock_status text;

-- Runs when an order's items are saved. If the same order is ever saved twice, the second
-- save is refused, so stock can't be taken twice. A count below zero means it was oversold.
create or replace function take_stock_for_order() returns trigger
language plpgsql set search_path = public as $$
begin
  update orders set stock_status = 'taken'
  where id in (select order_id from new_items) and stock_status is null;
  if not found then raise exception 'Stock was already taken for this order'; end if;

  update product_variants v
  set inventory_quantity = v.inventory_quantity - i.quantity, updated_at = now()
  from (select variant_id, sum(quantity)::int as quantity from new_items group by variant_id) i
  where v.id = i.variant_id;
  return null;
end $$;

drop trigger if exists take_stock on order_items;
create trigger take_stock after insert on order_items
  referencing new table as new_items
  for each statement execute function take_stock_for_order();

-- Put an order's items back in stock. Does nothing the second time.
create or replace function return_order_to_stock(p_order_id uuid) returns void
language plpgsql set search_path = public as $$
begin
  update orders set stock_status = 'returned' where id = p_order_id and stock_status = 'taken';
  if not found then return; end if;

  update product_variants v
  set inventory_quantity = v.inventory_quantity + i.quantity, updated_at = now()
  from (
    select variant_id, sum(quantity)::int as quantity
    from order_items where order_id = p_order_id group by variant_id
  ) i
  where v.id = i.variant_id;
end $$;

-- Only the server may call it
revoke execute on function return_order_to_stock(uuid) from public, anon, authenticated;
grant execute on function return_order_to_stock(uuid) to service_role;

