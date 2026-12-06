-- Update 23. Run in Supabase > SQL Editor BEFORE you push the update. Safe to run more than once.

-- 1) Shop profile: about text, logo, opening hours.
alter table shops add column if not exists about text;
alter table shops add column if not exists logo_path text;
alter table shops add column if not exists opens_at text;
alter table shops add column if not exists closes_at text;
alter table shops add column if not exists weekly_off smallint;
alter table shops drop constraint if exists shops_profile_check;
alter table shops add constraint shops_profile_check check (
  (about is null or char_length(about) <= 300)
  and (opens_at  is null or opens_at  ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
  and (closes_at is null or closes_at ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
  and (weekly_off is null or weekly_off between 0 and 6)
);

-- 2) Listings expire after 30 days unless the shop taps "Still available".
alter table listings add column if not exists last_confirmed_at timestamptz not null default now();
create index if not exists listings_fresh_idx on listings (status, last_confirmed_at);

-- 3) Safety limits. Reports and buyer events now go through functions that count per visitor.
--    Only a scrambled fingerprint of the address is stored (never the address itself).
alter table reports add column if not exists ip_hash text;
alter table listing_events add column if not exists ip_hash text;
create index if not exists reports_ip_idx on reports (ip_hash, created_at);
create index if not exists listing_events_ip_idx on listing_events (ip_hash, created_at);
create index if not exists listing_events_dedupe_idx on listing_events (listing_id, type, ip_hash, created_at);

create or replace function submit_report(_listing uuid, _reason text, _details text, _contact text, _ip text)
returns text language plpgsql security definer set search_path = public as $$
begin
  if _reason not in ('scam', 'wrong_info', 'sold', 'photos', 'other') then return 'bad'; end if;
  if not exists (select 1 from listings where id = _listing) then return 'bad'; end if;
  -- at most 5 reports per visitor per hour, and 30 per phone per day
  if _ip is not null and (select count(*) from reports where ip_hash = _ip and created_at > now() - interval '1 hour') >= 5 then
    return 'limit';
  end if;
  if (select count(*) from reports where listing_id = _listing and created_at > now() - interval '1 day') >= 30 then
    return 'limit';
  end if;
  insert into reports (listing_id, reason, details, contact, ip_hash)
  values (_listing, _reason, left(_details, 500), left(_contact, 60), _ip);
  return 'ok';
end $$;

create or replace function track_event(_listing uuid, _type event_type, _ip text)
returns void language plpgsql security definer set search_path = public as $$
declare _shop uuid;
begin
  select shop_id into _shop from listings where id = _listing and status in ('active', 'reserved');
  if _shop is null then return; end if;
  if _ip is not null then
    -- the same visitor counts once per phone and action every 30 minutes
    if exists (select 1 from listing_events where listing_id = _listing and type = _type and ip_hash = _ip
               and created_at > now() - interval '30 minutes') then return; end if;
    -- and at most 300 events per hour overall
    if (select count(*) from listing_events where ip_hash = _ip and created_at > now() - interval '1 hour') >= 300 then return; end if;
  end if;
  insert into listing_events (listing_id, shop_id, type, ip_hash) values (_listing, _shop, _type, _ip);
end $$;

revoke all on function submit_report(uuid, text, text, text, text) from public;
revoke all on function track_event(uuid, event_type, text) from public;
grant execute on function submit_report(uuid, text, text, text, text) to anon, authenticated;
grant execute on function track_event(uuid, event_type, text) to anon, authenticated;

-- Direct inserts are closed. Only the two functions above can add rows.
drop policy if exists events_insert on listing_events;
drop policy if exists reports_insert on reports;
