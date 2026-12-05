"use server";

import { UUID_RE } from "@/lib/format";
import { createSessionClient } from "@/lib/session";
import { hasSupabase } from "@/lib/supabase";

export type ReportState = { ok: boolean; err?: "bad" | "failed" };

const REASONS = ["scam", "wrong_info", "sold", "photos", "other"];

// A buyer reports a listing. No account needed. Everything is checked here on the server.
export async function reportListing(_prev: ReportState, formData: FormData): Promise<ReportState> {
  if (String(formData.get("website") ?? "")) return { ok: true }; // hidden trap field: only bots fill it
  const id = String(formData.get("id") ?? "");
  const reason = String(formData.get("reason") ?? "");
  const details = String(formData.get("details") ?? "").trim().slice(0, 500);
  const contact = String(formData.get("contact") ?? "").trim().slice(0, 60);
  if (!UUID_RE.test(id) || !REASONS.includes(reason)) return { ok: false, err: "bad" };
  if (!hasSupabase) return { ok: true }; // demo mode: nothing to save
  const supabase = await createSessionClient();
  const { error } = await supabase.from("reports").insert({
    listing_id: id,
    reason,
    details: details || null,
    contact: contact || null,
  });
  if (error) {
    console.error(`[report] failed: ${error.message.slice(0, 120)}`);
    return { ok: false, err: "failed" };
  }
  return { ok: true };
}
