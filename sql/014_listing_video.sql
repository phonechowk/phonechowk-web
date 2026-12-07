-- PhoneChowk update 40: one YouTube video per phone.
-- Run this in Supabase > SQL Editor BEFORE you push the update. Safe to run twice.
-- Only the 11-character YouTube video id is stored, never a web address.

alter table listings add column if not exists video_id text;

alter table listings drop constraint if exists listings_video_id_check;
alter table listings add constraint listings_video_id_check
  check (video_id is null or video_id ~ '^[A-Za-z0-9_-]{11}$');
