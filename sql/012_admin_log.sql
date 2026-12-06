-- Update 30. Run in Supabase > SQL Editor. Safe to run more than once.
-- A record of what admins did (approve, reject, remove, edit...). Admins can read and add rows.
-- Nobody can change or delete a row through the site, so the record stays honest.
create table if not exists admin_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  admin_id uuid references auth.users(id) on delete set null,
  admin_email text,
  action text not null,
  target_type text not null,
  target_id uuid,
  target_label text,
  detail text
);
create index if not exists admin_log_time_idx on admin_log (created_at desc);
alter table admin_log enable row level security;
drop policy if exists admin_log_read on admin_log;
create policy admin_log_read on admin_log for select to authenticated using (is_admin());
drop policy if exists admin_log_insert on admin_log;
create policy admin_log_insert on admin_log for insert to authenticated
  with check (is_admin() and admin_id = auth.uid());
