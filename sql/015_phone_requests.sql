-- PhoneChowk update 45: "Request a phone" (customers ask for a phone that is not listed).
-- Run this in Supabase > SQL Editor BEFORE you push the update. Safe to run twice.
-- The WhatsApp numbers are private: only admins can read them. Visitors can only ADD a request,
-- through the function below, which also limits spam.

create table if not exists phone_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  brand_id smallint references brands(id) on delete set null,
  model text not null check (char_length(model) between 2 and 60),
  storage_gb integer check (storage_gb is null or storage_gb in (16, 32, 64, 128, 256, 512, 1024)),
  budget_min integer not null check (budget_min >= 0),
  budget_max integer not null check (budget_max >= budget_min and budget_max <= 5000000),
  city_id smallint references cities(id) on delete set null,
  whatsapp text not null check (whatsapp ~ '^03[0-9]{9}$'),
  status text not null default 'open' check (status in ('open', 'closed')),
  ip_hash text
);
create index if not exists phone_requests_status_idx on phone_requests (status, created_at desc);
create index if not exists phone_requests_ip_idx on phone_requests (ip_hash, created_at);
create index if not exists phone_requests_wa_idx on phone_requests (whatsapp, created_at);

-- Which (request, phone) pairs an admin has already messaged about.
create table if not exists request_notified (
  request_id uuid not null references phone_requests(id) on delete cascade,
  listing_id uuid not null references listings(id) on delete cascade,
  notified_at timestamptz not null default now(),
  admin_id uuid references auth.users(id) on delete set null,
  primary key (request_id, listing_id)
);

alter table phone_requests enable row level security;
alter table request_notified enable row level security;

drop policy if exists phone_requests_admin_read on phone_requests;
create policy phone_requests_admin_read on phone_requests for select to authenticated using (is_admin());
drop policy if exists phone_requests_admin_update on phone_requests;
create policy phone_requests_admin_update on phone_requests for update to authenticated using (is_admin()) with check (is_admin());
drop policy if exists phone_requests_admin_delete on phone_requests;
create policy phone_requests_admin_delete on phone_requests for delete to authenticated using (is_admin());

drop policy if exists request_notified_admin_read on request_notified;
create policy request_notified_admin_read on request_notified for select to authenticated using (is_admin());
drop policy if exists request_notified_admin_insert on request_notified;
create policy request_notified_admin_insert on request_notified for insert to authenticated
  with check (is_admin() and admin_id = auth.uid());
drop policy if exists request_notified_admin_delete on request_notified;
create policy request_notified_admin_delete on request_notified for delete to authenticated using (is_admin());

-- The only way a visitor can add a request. Limits: 3 per visitor per day, 2 per number per day, 5 open per number.
create or replace function submit_phone_request(
  _brand smallint, _model text, _storage integer, _min integer, _max integer,
  _city smallint, _whatsapp text, _ip text
) returns text language plpgsql security definer set search_path = public as $$
begin
  if _whatsapp !~ '^03[0-9]{9}$' then return 'bad'; end if;
  if char_length(coalesce(_model, '')) < 2 or char_length(_model) > 60 then return 'bad'; end if;
  if _min < 0 or _max < _min or _max > 5000000 then return 'bad'; end if;
  if _storage is not null and _storage not in (16, 32, 64, 128, 256, 512, 1024) then return 'bad'; end if;
  if _brand is not null and not exists (select 1 from brands where id = _brand) then return 'bad'; end if;
  if _city is not null and not exists (select 1 from cities where id = _city and is_active) then return 'bad'; end if;

  if _ip is not null and (select count(*) from phone_requests where ip_hash = _ip and created_at > now() - interval '1 day') >= 3 then
    return 'limit';
  end if;
  if (select count(*) from phone_requests where whatsapp = _whatsapp and created_at > now() - interval '1 day') >= 2 then
    return 'limit';
  end if;
  if (select count(*) from phone_requests where whatsapp = _whatsapp and status = 'open' and created_at > now() - interval '90 days') >= 5 then
    return 'limit';
  end if;

  insert into phone_requests (brand_id, model, storage_gb, budget_min, budget_max, city_id, whatsapp, ip_hash)
  values (_brand, left(trim(_model), 60), _storage, _min, _max, _city, _whatsapp, _ip);
  return 'ok';
end $$;

revoke all on function submit_phone_request(smallint, text, integer, integer, integer, smallint, text, text) from public;
grant execute on function submit_phone_request(smallint, text, integer, integer, integer, smallint, text, text) to anon, authenticated;
