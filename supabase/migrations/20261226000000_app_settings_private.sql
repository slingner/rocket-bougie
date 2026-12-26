-- app_settings holds the Etsy sign-in tokens, but it was created without row level
-- security, so anyone with the public (publishable) key could read or change them.
-- Only the server uses this table, through the service role key, which bypasses RLS,
-- so no policies are needed.
alter table app_settings enable row level security;
revoke all on app_settings from anon, authenticated;
