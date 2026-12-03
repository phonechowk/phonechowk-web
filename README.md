# PhoneChowk web

Verified used-phone shops in Thatta. Next.js (App Router) + TypeScript + Tailwind, Supabase backend, deployed on Vercel.
Read `CLAUDE.md` for the business and security rules, and `database.sql` for the database.

## What is in this version

- `/` the existing landing page and shop sign-up form (plain HTML in `public/`, kept exactly as it was, plus Browse links)
- `/terms` and `/privacy` the existing legal pages
- `/phones` customer browse page with filters (brand, price, storage, condition, PTA, sort)
- `/phones/[id]` listing detail with "Contact on WhatsApp", call button, map link, disclaimer
- `/api/event` records views and contact clicks (validated on the server)
- Demo mode: with no Supabase keys, the site shows 13 sample listings and a "Demo" banner, and is hidden from Google (`noindex`)

- `/admin` first version of the admin area: login, dashboard counts, and a Catalog page to add cities, brands and models (see "Admin" below)
- Filters are themed dropdowns (bottom sheet on phones). Applied filters show as removable pills in one scrolling line. Add a city in /admin/catalog and switch it on: a City dropdown appears by itself.

Not built yet (next in `CLAUDE.md` build order): shop registration with KYC, admin, shop dashboard, Urdu, billing.

## Run it on your computer

You need Node.js 20 or newer (check with `node -v`).

```bash
npm install        # downloads the libraries listed in package.json
npm run dev        # starts the site at http://localhost:3000
```

Open http://localhost:3000/phones. Press `Ctrl+C` in the terminal to stop it.
Other commands: `npm run build` (makes the production version, also catches errors) and `npm run typecheck`.

## Put it on GitHub (organisation `phonechowk`)

1. On github.com, switch to the `phonechowk` organisation, click New repository, name it `phonechowk-web`, keep it Private, and do not add a README (this folder already has one).
2. In this folder run:

```bash
git init -b main                      # turns this folder into a git repository on a branch called main
git add .                             # picks every file (.gitignore keeps secrets and node_modules out)
git status                            # check: .env.local and node_modules must NOT be listed
git commit -m "First version: browse pages"
git remote add origin https://github.com/phonechowk/phonechowk-web.git   # tells git where the online copy lives
git push -u origin main               # uploads it
```

## Deploy on Vercel

1. vercel.com > Add New > Project > import `phonechowk/phonechowk-web`. Vercel detects Next.js by itself.
2. Deploy once with no environment variables. You get a demo site on a `.vercel.app` address to test on your phone.
3. Move your domain: open the old static project > Settings > Domains > remove the domain, then add it to this new project. This project serves the same landing page at `/`, so nothing changes for visitors. You can delete the old project afterwards.
4. Every `git push` to `main` now deploys automatically.

## Connect Supabase (turns demo mode off)

1. Create a Supabase project, open SQL Editor, paste all of `database.sql`, and run it once.
2. Project Settings > API: copy the Project URL and the anon (public) key.
3. Local: copy `.env.example` to `.env.local` and fill in the three values.
   Vercel: Project > Settings > Environment Variables, add the same three, then Redeploy.
4. NEVER put the service role key in any of these. Only the anon key.
5. Until shops can register in the app, add your first approved shop and listings by hand in the Supabase Table Editor (shop `status` = `approved`, listing `status` = `active`). Photos go in the `listing-images` bucket as `<shop_id>/<file>`, with a row in `listing_images`.

## The Browse links on the landing page

`public/index.html` has two links marked `BROWSE LINK` (header and hero). While the site is in demo mode, remove those two blocks so visitors do not land on sample listings, then add them back once at least a few real shops are listed.

## Where things are

```
app/phones/            browse and detail pages
app/api/event/         view and click tracking
components/            Header, Footer, ListingCard, FilterBar, ContactButtons ...
lib/strings.ts         ALL visible text (add Urdu here later)
lib/listings.ts        reads from Supabase, or from lib/seed.ts in demo mode
lib/filters.ts         checks every filter value from the address bar
public/                landing page, legal pages, logos, favicons
```

## Admin

1. In Supabase: Authentication > Users > Add user > Create new user (your email and a strong password, tick "Auto Confirm User").
2. Supabase > SQL Editor > paste all of `sql/002_admin_models_demo.sql` > Run. It adds the models table, makes that first user an admin, and adds a TEST shop with 13 test phones. It is safe to run twice.
3. Open `/admin/login` on your site and log in.

Remove the test shop and its phones before launch: run `delete from shops where slug = 'demo-mobile-zone';` in the SQL Editor.

How admin is protected: the page checks you are logged in AND listed in `admin_users`, every action checks again on the server, and the database (Row Level Security, `is_admin()`) refuses everyone else. It uses only the public key.
