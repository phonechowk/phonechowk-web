import { NextResponse } from "next/server";
import { UUID_RE } from "@/lib/format";
import { getSupabase } from "@/lib/supabase";

const TYPES = ["view", "whatsapp_click", "call_click"] as const;
type EventType = (typeof TYPES)[number];

const noContent = () => new NextResponse(null, { status: 204 });

// Records a buyer action on a live listing (used for shop stats and, maybe later, billing).
// All input is validated here on the server. The database also enforces this with Row Level Security.
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const { listingId, type } = (body ?? {}) as { listingId?: unknown; type?: unknown };
  if (typeof listingId !== "string" || !UUID_RE.test(listingId)) return new NextResponse(null, { status: 400 });
  if (typeof type !== "string" || !TYPES.includes(type as EventType)) return new NextResponse(null, { status: 400 });

  const sb = getSupabase();
  if (!sb) return noContent(); // demo mode: nothing to record

  const { data: listing } = await sb
    .from("listings")
    .select("id, shop_id")
    .eq("id", listingId)
    .in("status", ["active", "reserved"])
    .maybeSingle();
  if (!listing) return noContent();

  const { error } = await sb.from("listing_events").insert({
    listing_id: listing.id,
    shop_id: listing.shop_id,
    type,
  });
  if (error) console.error("event insert failed:", error.message);
  return noContent();
}
