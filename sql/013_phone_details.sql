-- PhoneChowk update 38: more phone details.
-- Run this in Supabase > SQL Editor BEFORE you push the update.
-- Safe to run twice.

alter table listings add column if not exists network_lock text;
alter table listings add column if not exists model_origin text;
alter table listings add column if not exists checks text[] not null default '{}';

alter table listings drop constraint if exists listings_network_lock_check;
alter table listings add constraint listings_network_lock_check
  check (network_lock is null or network_lock in ('factory_unlocked', 'jv'));

alter table listings drop constraint if exists listings_model_origin_check;
alter table listings add constraint listings_model_origin_check
  check (model_origin is null or model_origin in ('hk', 'usa', 'uae', 'japan', 'pakistan', 'china', 'other'));
