-- Update 20. Run in Supabase > SQL Editor. Safe to run more than once.
-- A rejected shop may move itself back to "pending" (when it sends its documents again).
-- Everything else about status, plan and fees stays admin-only.
create or replace function protect_shop_admin_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not is_admin() then
    if (new.status is distinct from old.status
        and not (old.status = 'rejected' and new.status = 'pending'))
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
