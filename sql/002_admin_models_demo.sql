-- PhoneChowk: admin, models list, and TEST phones.
-- Run in Supabase > SQL Editor. Safe to run more than once.
--
-- BEFORE running: Supabase > Authentication > Users > Add user > Create new user.
-- Enter your email and a strong password, and tick "Auto Confirm User".
-- That login becomes the admin (part 2) and owns the test shop (part 3).

-- 1) Models list. The admin adds models here; shops will pick from it later. ----------
create table if not exists models (
  id        integer generated always as identity primary key,
  brand_id  smallint not null references brands (id) on delete cascade,
  name      text not null,
  slug      text not null,
  is_active boolean not null default true,
  unique (brand_id, slug)
);
alter table models enable row level security;      -- RLS stays on for every table

drop policy if exists models_read on models;
create policy models_read on models for select using (true);
drop policy if exists models_admin on models;
create policy models_admin on models for all using (is_admin()) with check (is_admin());

-- Permissions for the website's public key. RLS above still decides who can do what.
grant select on models to anon, authenticated;
grant insert, update, delete on models to authenticated;
grant insert, update on cities to authenticated;
grant insert, update on brands to authenticated;

-- 2) Make the FIRST login (yours) an admin. ------------------------------------------
insert into admin_users (user_id)
select id from auth.users order by created_at limit 1
on conflict do nothing;

-- 3) TEST shop and phones, so the site is not empty. ---------------------------------
-- Everything here is fake (shop "Demo Mobile Zone", phone 03000000001).
-- Remove it all before launch with:   delete from shops where slug = 'demo-mobile-zone';
insert into shops (owner_id, name, slug, phone, whatsapp, city_id, area, status, approved_at)
select u.id, 'Demo Mobile Zone', 'demo-mobile-zone', '03000000001', '03000000001',
       c.id, 'Main Bazaar, Thatta', 'approved', now()
from (select id from auth.users order by created_at limit 1) u
join cities c on c.slug = 'thatta'
where not exists (select 1 from shops where slug = 'demo-mobile-zone')
  and not exists (select 1 from shops where owner_id = u.id);

insert into listings (shop_id, brand_id, model, storage_gb, ram_gb, color, condition_score,
                      battery_health, pta, price_pkr, accessories, warranty_note, description,
                      status, reserved_at, sold_at)
select s.id, b.id, v.model, v.storage, v.ram, v.color, v.cond, v.batt, v.pta::pta_status, v.price,
       v.acc, v.warr, v.descr, v.status::listing_status,
       case when v.status = 'reserved' then now() end,
       case when v.status = 'sold' then now() end
from shops s
cross join (values
  ('apple',   'iPhone 13',     128, 4, 'Midnight',         9, 88, 'pta_approved', 118000, 'Box and cable', '7 days checking warranty', 'Test listing. Clean phone, no scratches on screen. Face ID works.', 'active'),
  ('apple',   'iPhone 12',     128, 4, 'Blue',             8, 84, 'pta_approved',  84000, 'Cable only',    null,                       'Test listing. Light marks on the frame. Original screen.',          'active'),
  ('apple',   'iPhone 11',      64, 4, 'Black',            8, 79, 'non_pta',       49500, null,            null,                       'Test listing. Non-PTA.',                                            'active'),
  ('samsung', 'Galaxy A34',    128, 6, 'Awesome Graphite', 9, 94, 'pta_approved',  43000, 'Box, charger',  '1 month shop warranty',    'Test listing.',                                                     'active'),
  ('samsung', 'Galaxy S21',    128, 8, 'Phantom Gray',     8, 86, 'pta_approved',  69000, null,            null,                       'Test listing. Reserved for a buyer.',                               'reserved'),
  ('oppo',    'Reno 7',        128, 8, 'Startrails Blue',  9, 92, 'pta_approved',  39500, 'Box, charger',  null,                       'Test listing.',                                                     'active'),
  ('oppo',    'A57',            64, 4, 'Glowing Black',    7, 81, 'pta_approved',  20500, null,            null,                       'Test listing.',                                                     'active'),
  ('vivo',    'V23',           128, 8, 'Sunshine Gold',    8, 87, 'pta_approved',  41000, null,            null,                       'Test listing. Colour-changing back panel.',                         'active'),
  ('vivo',    'Y21',            64, 4, 'Metallic Blue',    7, 83, 'pta_approved',  18500, null,            null,                       'Test listing. Sold.',                                               'sold'),
  ('xiaomi',  'Redmi Note 11', 128, 6, 'Graphite Gray',    8, 85, 'pta_approved',  29500, null,            null,                       'Test listing.',                                                     'active'),
  ('infinix', 'Note 12',       128, 8, 'Force Black',      9, 96, 'pta_approved',  24500, 'Box, charger',  null,                       'Test listing.',                                                     'active'),
  ('tecno',   'Spark 10 Pro',  128, 8, 'Pearl White',      6, 78, 'pta_approved',  22000, null,            null,                       'Test listing.',                                                     'active'),
  ('realme',  '9 Pro',         128, 6, 'Aurora Green',     8, 90, 'pta_approved',  31500, null,            null,                       'Test listing. Sold.',                                               'sold')
) as v(brand, model, storage, ram, color, cond, batt, pta, price, acc, warr, descr, status)
join brands b on b.slug = v.brand
where s.slug = 'demo-mobile-zone'
  and not exists (select 1 from listings l where l.shop_id = s.id);
