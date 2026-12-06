import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/siteUrl";

// Tells search engines what they may read. Private areas stay out of Google.
// (/shop/ with the slash, so the public /shops/ pages are NOT blocked.)
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin/", "/shop/", "/api/", "/saved"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
