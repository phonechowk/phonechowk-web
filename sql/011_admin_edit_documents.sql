-- Update 24. Run in Supabase > SQL Editor. Safe to run more than once.
-- Lets an admin replace a shop's documents (CNIC, shop photo) in the private "kyc" bucket.
drop policy if exists "kyc admin write" on storage.objects;
create policy "kyc admin write" on storage.objects for insert to authenticated
  with check (bucket_id = 'kyc' and is_admin());
drop policy if exists "kyc admin delete" on storage.objects;
create policy "kyc admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'kyc' and is_admin());
