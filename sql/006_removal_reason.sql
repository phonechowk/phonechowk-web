-- Update 19: admin can remove a listing and say why (the shop sees the reason).
alter table listings add column if not exists removed_reason text;
