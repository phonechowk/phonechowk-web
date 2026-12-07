import { NextResponse } from "next/server";
import { getCities } from "@/lib/listings";
import { SEED_BRANDS } from "@/lib/seed";
import { getSupabase } from "@/lib/supabase";

// The brand and city lists for the "Request a phone" pop-up (loaded when it is first opened).
export async function GET() {
  const sb = getSupabase();
  const brands = sb
    ? (((await sb.from("brands").select("id, name").order("name")).data ?? []) as { id: number; name: string }[])
    : SEED_BRANDS.map((b, i) => ({ id: i + 1, name: b.name }));
  const cities = await getCities();
  return NextResponse.json(
    { brands, cities: cities.map((c) => ({ id: c.id, name: c.name, slug: c.slug })) },
    { headers: { "Cache-Control": "public, max-age=300, s-maxage=300" } },
  );
}
