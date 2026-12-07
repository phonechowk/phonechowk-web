import { NextResponse } from "next/server";
import { ipHash } from "@/lib/clientHash";
import { BUDGET_MAX, STORAGES } from "@/lib/requests";
import { getSupabase } from "@/lib/supabase";

const json = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const int = (v: unknown) => (typeof v === "number" && Number.isInteger(v) ? v : null);

// A customer asks for a phone that is not listed. Everything is checked here, and again by the database
// function (which also limits spam). The WhatsApp number is stored where only admins can read it.
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try {
    b = (await req.json()) as Record<string, unknown>;
  } catch {
    return json({ error: "bad" }, 400);
  }

  // Hidden "website" box: people never fill it, bots do. Pretend it worked.
  if (typeof b.website === "string" && b.website.trim() !== "") return json({ ok: true });

  const model = String(b.model ?? "").replace(/[^\p{L}\p{N}+\- .]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  const whatsapp = String(b.whatsapp ?? "").replace(/[\s-]/g, "").replace(/^\+?92/, "0");
  const min = int(b.budgetMin);
  const max = int(b.budgetMax);
  const storage = b.storageGb === null || b.storageGb === undefined ? null : int(b.storageGb);
  const brand = b.brandId === null || b.brandId === undefined ? null : int(b.brandId);
  const city = b.cityId === null || b.cityId === undefined ? null : int(b.cityId);

  if (model.length < 2) return json({ error: "model" }, 400);
  if (!/^03[0-9]{9}$/.test(whatsapp)) return json({ error: "whatsapp" }, 400);
  if (b.consent !== true) return json({ error: "consent" }, 400);
  if (min === null || max === null || min < 0 || max < min || max > BUDGET_MAX * 10) return json({ error: "bad" }, 400);
  if (storage !== null && !(STORAGES as readonly number[]).includes(storage)) return json({ error: "bad" }, 400);
  if ((b.brandId != null && brand === null) || (b.cityId != null && city === null)) return json({ error: "bad" }, 400);

  const sb = getSupabase();
  if (!sb) return json({ ok: true }); // demo mode: nothing is saved

  const { data, error } = await sb.rpc("submit_phone_request", {
    _brand: brand, _model: model, _storage: storage, _min: min, _max: max, _city: city, _whatsapp: whatsapp, _ip: ipHash(req.headers),
  });
  if (error) {
    console.error("phone request failed:", error.message.slice(0, 120));
    return json({ error: "failed" }, 500);
  }
  if (data === "limit") return json({ error: "limit" }, 429);
  if (data !== "ok") return json({ error: "bad" }, 400);
  return json({ ok: true });
}
