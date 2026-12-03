-- PhoneChowk database schema for Supabase (Postgres).
-- Run in the Supabase SQL editor, or save as a migration. Review before applying.
-- Row Level Security (RLS) is switched on for every table. Never turn it off.

create extension if not exists pgcrypto;

-- Enums ---------------------------------------------------------------------
create type shop_status    as enum ('pending', 'approved', 'rejected', 'suspended');
create type shop_plan      as enum ('free', 'pro');
create type pta_status     as enum ('pta_approved', 'non_pta', 'unknown');
create type listing_status as enum ('draft', 'active', 'reserved', 'sold', 'removed');
create type event_type     as enum ('view', 'whatsapp_click', 'call_click');

-- Helpers -------------------------------------------------------------------
create table admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table admin_users enable row level security;   -- no policies: only the service role can touch it

create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admin_users where user_id = auth.uid());
$$;

create function set_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- Lookup tables -------------------------------------------------------------
create table cities (
  id        smallint generated always as identity primary key,
  name      text not null,
  slug      text not null unique,
  is_active boolean not null default false     -- only active cities show in the filter
);

create table brands (
  id   smallint generated always as identity primary key,
  name text not null unique,
  slug text not null unique
);

-- Shops ---------------------------------------------------------------------
create table shops (
  id                uuid primary key default gen_random_uuid(),
  owner_id          uuid not null unique references auth.users (id) on delete cascade,  -- one shop per owner for v1
  name              text not null,
  slug              text not null unique,
  phone             text not null check (phone ~ '^03[0-9]{9}$'),
  whatsapp          text check (whatsapp ~ '^03[0-9]{9}$'),
  city_id           smallint not null references cities (id),
  area              text not null,
  address           text,
  lat               double precision check (lat between -90 and 90),
  lng               double precision check (lng between -180 and 180),
  maps_url          text,
  status            shop_status not null default 'pending',
  rejection_reason  text,
  plan              shop_plan not null default 'free',
  featured_until    timestamptz,
  fee_paid_pkr      integer not null default 0 check (fee_paid_pkr >= 0),
  approved_at       timestamptz,
  approved_by       uuid references auth.users (id),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index shops_city_status_idx on shops (city_id, status);
create trigger shops_updated_at before update on shops
  for each row execute function set_updated_at();

-- Shop owners must not be able to approve themselves, change plan or fees.
create function protect_shop_admin_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not is_admin() then
    if new.status         is distinct from old.status
    or new.plan           is distinct from old.plan
    or new.featured_until is distinct from old.featured_until
    or new.fee_paid_pkr   is distinct from old.fee_paid_pkr
    or new.approved_at    is distinct from old.approved_at
    or new.approved_by    is distinct from old.approved_by
    or new.owner_id       is distinct from old.owner_id then
      raise exception 'Only admins can change status, plan, fees or ownership';
    end if;
  end if;
  return new;
end $$;
create trigger shops_protect_admin_fields before update on shops
  for each row execute function protect_shop_admin_fields();

-- KYC documents (files live in the private "kyc" storage bucket) --------------
create table shop_kyc (
  shop_id         uuid primary key references shops (id) on delete cascade,
  cnic_front_path text,
  cnic_back_path  text,
  shop_photo_path text,
  submitted_at    timestamptz not null default now(),
  reviewed_by     uuid references auth.users (id),
  reviewed_at     timestamptz,
  notes           text
);

-- Listings --------------------------------------------------------------------
create table listings (
  id               uuid primary key default gen_random_uuid(),
  shop_id          uuid not null references shops (id) on delete cascade,
  brand_id         smallint not null references brands (id),
  model            text not null,
  storage_gb       smallint check (storage_gb > 0),
  ram_gb           smallint check (ram_gb > 0),
  color            text,
  condition_score  smallint not null check (condition_score between 1 and 10),
  battery_health   smallint check (battery_health between 1 and 100),
  pta              pta_status not null default 'unknown',
  price_pkr        integer not null check (price_pkr > 0),
  accessories      text,
  warranty_note    text,
  description      text,
  status           listing_status not null default 'draft',
  reserved_at      timestamptz,
  sold_at          timestamptz,
  sold_price_pkr   integer check (sold_price_pkr > 0),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index listings_browse_idx on listings (status, price_pkr);
create index listings_brand_idx  on listings (brand_id);
create index listings_shop_idx   on listings (shop_id);
create trigger listings_updated_at before update on listings
  for each row execute function set_updated_at();

-- IMEI is private: never shown publicly, visible only to the shop and admins.
create table listing_private (
  listing_id uuid primary key references listings (id) on delete cascade,
  imei       text check (imei ~ '^[0-9]{15}$')
);

create table listing_images (
  id         uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings (id) on delete cascade,
  path       text not null,                      -- path inside the "listing-images" bucket
  position   smallint not null default 0,
  unique (listing_id, position)
);

-- Buyer actions, used for shop stats and possible per-lead billing later.
create table listing_events (
  id         bigint generated always as identity primary key,
  listing_id uuid not null references listings (id) on delete cascade,
  shop_id    uuid not null references shops (id) on delete cascade,
  type       event_type not null,
  created_at timestamptz not null default now()
);
create index listing_events_shop_idx on listing_events (shop_id, created_at);

-- Buyer reports about suspicious listings.
create table reports (
  id         uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings (id) on delete cascade,
  reason     text not null,
  details    text,
  contact    text,
  resolved   boolean not null default false,
  created_at timestamptz not null default now()
);

-- Row Level Security ----------------------------------------------------------
alter table cities           enable row level security;
alter table brands           enable row level security;
alter table shops            enable row level security;
alter table shop_kyc         enable row level security;
alter table listings         enable row level security;
alter table listing_private  enable row level security;
alter table listing_images   enable row level security;
alter table listing_events   enable row level security;
alter table reports          enable row level security;

-- cities and brands: everyone reads, admins edit
create policy cities_read on cities for select using (true);
create policy cities_admin on cities for all using (is_admin()) with check (is_admin());
create policy brands_read on brands for select using (true);
create policy brands_admin on brands for all using (is_admin()) with check (is_admin());

-- shops
create policy shops_public_read on shops for select using (status = 'approved');
create policy shops_owner_read on shops for select to authenticated using (owner_id = auth.uid());
create policy shops_owner_insert on shops for insert to authenticated
  with check (owner_id = auth.uid() and status = 'pending' and plan = 'free'
              and featured_until is null and fee_paid_pkr = 0);
create policy shops_owner_update on shops for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy shops_admin on shops for all using (is_admin()) with check (is_admin());

-- shop_kyc: owner and admins only, never public
create policy kyc_owner on shop_kyc for all to authenticated
  using (exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid()));
create policy kyc_admin on shop_kyc for all using (is_admin()) with check (is_admin());

-- listings
create policy listings_public_read on listings for select
  using (status in ('active', 'reserved', 'sold')
         and exists (select 1 from shops s where s.id = shop_id and s.status = 'approved'));
create policy listings_owner_read on listings for select to authenticated
  using (exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid()));
create policy listings_owner_insert on listings for insert to authenticated
  with check (status <> 'removed'
              and exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid() and s.status = 'approved'));
create policy listings_owner_update on listings for update to authenticated
  using (status <> 'removed'
         and exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid() and s.status = 'approved'))
  with check (status <> 'removed'
              and exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid() and s.status = 'approved'));
create policy listings_owner_delete on listings for delete to authenticated
  using (exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid()));
create policy listings_admin on listings for all using (is_admin()) with check (is_admin());

-- listing_private (IMEI)
create policy listing_private_owner on listing_private for all to authenticated
  using (exists (select 1 from listings l join shops s on s.id = l.shop_id
                 where l.id = listing_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from listings l join shops s on s.id = l.shop_id
                      where l.id = listing_id and s.owner_id = auth.uid()));
create policy listing_private_admin on listing_private for all using (is_admin()) with check (is_admin());

-- listing_images
create policy images_public_read on listing_images for select
  using (exists (select 1 from listings l join shops s on s.id = l.shop_id
                 where l.id = listing_id and l.status in ('active', 'reserved', 'sold') and s.status = 'approved'));
create policy images_owner on listing_images for all to authenticated
  using (exists (select 1 from listings l join shops s on s.id = l.shop_id
                 where l.id = listing_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from listings l join shops s on s.id = l.shop_id
                      where l.id = listing_id and s.owner_id = auth.uid()));
create policy images_admin on listing_images for all using (is_admin()) with check (is_admin());

-- listing_events: anyone can record an event on a live listing; shops read their own
create policy events_insert on listing_events for insert to anon, authenticated
  with check (exists (select 1 from listings l
                      where l.id = listing_id and l.shop_id = listing_events.shop_id and l.status in ('active', 'reserved')));
create policy events_owner_read on listing_events for select to authenticated
  using (exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid()));
create policy events_admin on listing_events for select using (is_admin());

-- reports: anyone can report; only admins read
create policy reports_insert on reports for insert to anon, authenticated with check (true);
create policy reports_admin on reports for all using (is_admin()) with check (is_admin());

-- Storage buckets and policies -----------------------------------------------
-- Path convention for both buckets: <shop_id>/<file name>
insert into storage.buckets (id, name, public) values
  ('listing-images', 'listing-images', true),
  ('kyc', 'kyc', false)
on conflict (id) do nothing;

create policy "listing images public read" on storage.objects for select
  using (bucket_id = 'listing-images');
create policy "listing images owner write" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-images' and exists (
    select 1 from shops s where s.owner_id = auth.uid() and s.status = 'approved'
      and s.id::text = (storage.foldername(name))[1]));
create policy "listing images owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-images' and exists (
    select 1 from shops s where s.owner_id = auth.uid()
      and s.id::text = (storage.foldername(name))[1]));

create policy "kyc owner upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'kyc' and exists (
    select 1 from shops s where s.owner_id = auth.uid()
      and s.id::text = (storage.foldername(name))[1]));
create policy "kyc owner read" on storage.objects for select to authenticated
  using (bucket_id = 'kyc' and exists (
    select 1 from shops s where s.owner_id = auth.uid()
      and s.id::text = (storage.foldername(name))[1]));
create policy "kyc admin read" on storage.objects for select to authenticated
  using (bucket_id = 'kyc' and is_admin());

-- Starter data -------------------------------------------------------------------
insert into cities (name, slug, is_active) values ('Thatta', 'thatta', true);
insert into brands (name, slug) values
  ('Apple', 'apple'), ('Samsung', 'samsung'), ('Oppo', 'oppo'), ('Vivo', 'vivo'),
  ('Xiaomi', 'xiaomi'), ('Infinix', 'infinix'), ('Tecno', 'tecno'), ('Realme', 'realme'),
  ('Huawei', 'huawei'), ('Honor', 'honor'), ('Nokia', 'nokia'), ('Other', 'other');
