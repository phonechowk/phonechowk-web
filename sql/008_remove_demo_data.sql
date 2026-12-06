-- OPTIONAL. Run this only when you are ready to delete the TEST shop and its phones.
-- It removes the shop "Demo Mobile Zone" with all its phones, photos records and stats.
-- It cannot be undone.
delete from shops where slug = 'demo-mobile-zone';
