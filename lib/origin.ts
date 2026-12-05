import { headers } from "next/headers";

// The website's own address (like https://phonechowk.com), for links that must work outside the site,
// such as the phone link inside a WhatsApp message. Set NEXT_PUBLIC_SITE_URL once the real domain is live.
export async function getOrigin(): Promise<string> {
  const fixed = process.env.NEXT_PUBLIC_SITE_URL;
  if (fixed && /^https?:\/\//.test(fixed)) return fixed.replace(/\/+$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
