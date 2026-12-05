-- PhoneChowk: extended RAM (like 4+4 GB) and "was" price (discount). Run in Supabase > SQL Editor. Safe to run twice.

-- Extended (virtual) RAM, shown as "4+4 GB RAM" when ram_gb = 4 and ram_extra_gb = 4.
alter table listings add column if not exists ram_extra_gb smallint check (ram_extra_gb > 0);

-- The earlier price. When set, buyers see it crossed out with the % off and the amount saved.
alter table listings add column if not exists compare_price_pkr integer check (compare_price_pkr > 0);

alter table listings drop constraint if exists listings_compare_price_check;
alter table listings add constraint listings_compare_price_check
  check (compare_price_pkr is null or compare_price_pkr > price_pkr);
