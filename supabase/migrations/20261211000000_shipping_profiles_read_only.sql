-- The original "admin_all" policy had no role or command restriction, so it let
-- anyone with the public (publishable) key insert, update, or delete shipping
-- profiles. Admin writes go through the service role key, which bypasses RLS,
-- so the storefront only needs read access (checkout joins shipping_profiles).
drop policy if exists "admin_all" on shipping_profiles;

create policy "Public can read shipping profiles"
  on shipping_profiles for select using (true);
