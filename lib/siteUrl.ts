// The public address of the site, used in the sitemap and robots file.
// Set NEXT_PUBLIC_SITE_URL in Vercel once the domain is live; until then Vercel's own address is used.
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");
