import { NextResponse } from "next/server";
import { UUID_RE } from "@/lib/format";
import { ipHash } from "@/lib/clientHash";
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

  // The database function dedupes (one view per visitor per 30 minutes) and rate-limits.
  const { error } = await sb.rpc("track_event", { _listing: listingId, _type: type, _ip: ipHash(req.headers) });
  if (error) console.error("event failed:", error.message);
  return noContent();
}
