# PhoneChowk

A marketplace where **verified mobile shops** list **used phones** and buyers browse, then contact the shop directly. Launch city: **Thatta**, Sindh, Pakistan. More cities later.

The brand name is written **PhoneChowk** (capital P and C). The handle and domain are lowercase: `phonechowk`.

## Business rules (do not change without asking)

- Only **shops with a physical location** can sell. No individual sellers. Shops register, upload KYC (CNIC front and back, shop photo, shop location), and an admin approves them before they can list.
- **No checkout and no payments for phones.** Buyers contact the shop via WhatsApp or visit. PhoneChowk is a listing marketplace and is not a party to any sale. Keep the disclaimer visible on listing pages and in the footer.
- A listing shows: brand, model, storage, RAM, colour, condition out of 10, battery health, PTA status (PTA approved / non-PTA / unknown), price in PKR, photos, shop name and area. The IMEI is **private** (shop and admin only).
- A shop marks a phone `reserved` or `sold`. Sold items stay visible, marked as sold.
- Buyers need no account. Browsing is free.
- Filters: city (Thatta only at first), price range, brand, storage, condition, PTA status, sort by newest or price.
- Money so far: shop registration fee Rs 1,000 to 5,000, with the first 10 shops free. **Open decision:** a 5 to 15 percent commission is probably too high for phones and is easy to dodge because there is no checkout. Prefer a monthly plan, a small flat fee per sold phone (Rs 200 to 500), or paid "featured" placement. Per-lead billing is possible using `listing_events`. Ask the owner before building any billing.
- Pro plan later: listings from pro shops rank higher (`shops.plan`, `shops.featured_until`).

## Stack

- Web: **Next.js (App Router) + TypeScript + Tailwind CSS**, deployed on **Vercel**.
- Backend: **Supabase** (Postgres, Auth, Storage). Schema and security rules are in `database.sql`.
- Later: a **Flutter** app for Android and iOS using the same Supabase backend, so keep business logic in the database and API, not only in the web UI.
- DNS and email forwarding: Cloudflare.
- GitHub org: `phonechowk`. Never commit secrets.

## Security rules

- **Row Level Security stays on for every table.** New tables get RLS and policies in the same migration.
- The Supabase **service role key is server-only**. Never put it in client code or any `NEXT_PUBLIC_` variable. Only the public anon key goes to the browser.
- KYC files go in the **private** `kyc` bucket and are opened only with short-lived signed URLs, by the owner or an admin.
- Never log or display CNIC numbers or images in analytics, error reports or console output.
- Validate all input on the server, not just in the browser.
- Auth is an **open decision**: phone OTP by SMS needs a paid SMS provider and delivery in Pakistan can be unreliable. Options are WhatsApp-based manual approval followed by email magic link, or email and password. Ask the owner before choosing.

## Users and design

- Shopkeepers often use **low-end Android phones on slow mobile data**. Build mobile-first, compress images on upload, lazy-load images, keep pages light.
- Support **English and Urdu** (right-to-left) soon. Do not hard-code text in components; use a translations file.
- Prices are in **PKR**, shown like `Rs 45,000`. Pakistani mobile numbers are stored as `03XXXXXXXXX` (11 digits). Build WhatsApp links as `https://wa.me/92XXXXXXXXXX` (drop the leading 0, add 92).
- Brand: orange `#FF8A3D`, ink `#14181F`, white. Logo is an orange location pin with a phone. Support light and dark mode. Use the logo files in the website repo.
- Accessibility: visible focus states, labels on every input, 48px tap targets, good contrast.

## How to work

- Start in **Plan mode** (Shift+Tab) for anything bigger than a small fix.
- Make small changes, run the app, and test before reporting done. Show the user what to click to check it.
- The owner is learning development. When you use a command or tool, say in one line what it does.
- Keep `database.sql` or numbered migrations as the source of truth for the schema. Do not change the database through the dashboard without recording it.
- Admin panel is a **separate area** (`/admin`), reachable only by users listed in `admin_users`.

## Build order

1. Supabase project, apply `database.sql`, generate TypeScript types.
2. Public browse pages: listing grid, filters, listing detail with "Contact on WhatsApp".
3. Shop registration and KYC upload.
4. Admin: review and approve shops, remove listings, handle reports.
5. Shop dashboard: add and edit listings, upload photos, mark sold.
6. Urdu, analytics, then plans and billing.
7. Flutter app.
