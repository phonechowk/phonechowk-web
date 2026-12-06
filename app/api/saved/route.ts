import { NextResponse } from "next/server";
import { UUID_RE } from "@/lib/format";
import { getListingsByIds } from "@/lib/listings";

// Loads the phones a buyer saved (by id) so the Saved page shows fresh prices and status.
export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("ids") ?? "";
  const ids = [...new Set(raw.split(",").filter((x) => UUID_RE.test(x)))].slice(0, 50);
  const { rows, failed } = await getListingsByIds(ids);
  const found = new Set(rows.map((r) => r.id));
  return NextResponse.json(
    { rows, missing: failed ? [] : ids.filter((i) => !found.has(i)), failed },
    { headers: { "Cache-Control": "no-store" } },
  );
}
