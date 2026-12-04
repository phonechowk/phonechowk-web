-- PhoneChowk: shop side. Run in Supabase > SQL Editor. Safe to run more than once.

-- A phone can have at most 5 photos, enforced by the database itself.
create or replace function limit_listing_images() returns trigger
language plpgsql as $$
begin
  if (select count(*) from listing_images where listing_id = new.listing_id) >= 5 then
    raise exception 'A listing can have at most 5 photos';
  end if;
  return new;
end $$;

drop trigger if exists listing_images_limit on listing_images;
create trigger listing_images_limit before insert on listing_images
  for each row execute function limit_listing_images();

-- Make sure logged-in shops can use their tables (Row Level Security still decides what they may touch).
grant select, insert, update on shops to authenticated;
grant select, insert, update on shop_kyc to authenticated;
grant select, insert, update, delete on listings to authenticated;
grant select, insert, update, delete on listing_private to authenticated;
grant select, insert, update, delete on listing_images to authenticated;
