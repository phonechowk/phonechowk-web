import type { MetadataRoute } from "next";
import { freshRule } from "@/lib/listings";
import { SEED_LISTINGS } from "@/lib/seed";
import { SITE_URL } from "@/lib/siteUrl";
import { getSupabase } from "@/lib/supabase";

export const revalidate = 3600; // rebuilt at most once an hour

// The list of pages Google should know about: home, browse, every verified shop and every live phone.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const at = (path: string, changeFrequency: "daily" | "weekly" | "monthly", priority: number, lastModified?: string) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency,
    priority,
    ...(lastModified ? { lastModified } : {}),
  });
  const out: MetadataRoute.Sitemap = [at("/", "weekly", 1), at("/phones", "daily", 0.9), at("/terms", "monthly", 0.2), at("/privacy", "monthly", 0.2)];

  const sb = getSupabase();
  if (!sb) {
    for (const l of SEED_LISTINGS) out.push(at(`/phones/${l.id}`, "weekly", 0.6));
    return out;
  }
  try {
    const { data: shops } = await sb
      .from("shops")
      .select("slug,updated_at,cities!inner(is_active)")
      .eq("status", "approved")
      .eq("cities.is_active", true)
      .limit(2000);
    for (const s of shops ?? []) out.push(at(`/shops/${s.slug}`, "weekly", 0.5, s.updated_at));
    const { data: phones } = await sb
      .from("listings")
      .select("id,updated_at,shops!inner(cities!inner(is_active))")
      .in("status", ["active", "reserved"])
      .or(freshRule())
      .eq("shops.cities.is_active", true)
      .order("created_at", { ascending: false })
      .limit(5000);
    for (const l of phones ?? []) out.push(at(`/phones/${l.id}`, "weekly", 0.6, l.updated_at));
  } catch (e) {
    console.error("sitemap failed:", (e as Error).message);
  }
  return out;
}
