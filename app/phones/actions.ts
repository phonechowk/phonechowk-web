"use server";

import { headers } from "next/headers";
import { ipHash } from "@/lib/clientHash";
import { UUID_RE } from "@/lib/format";
import { createSessionClient } from "@/lib/session";
import { hasSupabase } from "@/lib/supabase";

export type ReportState = { ok: boolean; err?: "bad" | "failed" | "limit" };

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
  const { data, error } = await supabase.rpc("submit_report", {
    _listing: id,
    _reason: reason,
    _details: details || null,
    _contact: contact || null,
    _ip: ipHash(await headers()),
  });
  if (error) {
    console.error(`[report] failed: ${error.message.slice(0, 120)}`);
    return { ok: false, err: "failed" };
  }
  if (data === "limit") return { ok: false, err: "limit" };
  if (data !== "ok") return { ok: false, err: "bad" };
  return { ok: true };
}
