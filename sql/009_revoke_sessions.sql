-- Update 22. Run in Supabase > SQL Editor. Safe to run more than once.
-- Lets the admin tool sign a shopkeeper out of every device.
-- Only the server key (service_role) can run it. Visitors and shops cannot.
create or replace function revoke_user_sessions(target uuid) returns void
language plpgsql security definer set search_path = auth, public as $$
begin
  delete from auth.sessions where user_id = target;  -- its refresh tokens go with it
end $$;
revoke all on function revoke_user_sessions(uuid) from public, anon, authenticated;
grant execute on function revoke_user_sessions(uuid) to service_role;
