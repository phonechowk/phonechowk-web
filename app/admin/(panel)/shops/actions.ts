"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { UUID_RE } from "@/lib/format";
import { createSessionClient } from "@/lib/session";

async function requireAdmin() {
  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data } = await supabase.rpc("is_admin");
  if (data !== true) redirect("/admin/login");
  return { supabase, user };
}

// Approve, reject or suspend a shop. Only admins pass requireAdmin(), and the database
// also stops anyone else from changing a shop's status.
export async function reviewShop(formData: FormData) {
  const { supabase, user } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!UUID_RE.test(id)) redirect("/admin/shops?err=bad_request");
  if (!["approved", "rejected", "suspended", "pending"].includes(decision)) redirect(`/admin/shops/${id}?err=bad_request`);

  const reason = String(formData.get("reason") ?? "").trim().slice(0, 300);
  const now = new Date().toISOString();
  const patch: Record<string, unknown> = {
    status: decision,
    rejection_reason: decision === "rejected" || decision === "suspended" ? reason || null : null,
  };
  if (decision === "approved") {
    patch.approved_at = now;
    patch.approved_by = user.id;
  }
  // .select("id") tells us how many rows really changed (0 would mean the database refused silently).
  const { data: changed, error } = await supabase.from("shops").update(patch).eq("id", id).select("id");
  if (error || !changed || changed.length === 0) {
    const why = error?.message ?? "No row was changed (the database did not allow it).";
    console.error(`[admin] review failed: ${why.slice(0, 160)}`);
    redirect(`/admin/shops/${id}?err=failed&d=${encodeURIComponent(why.slice(0, 160))}`);
  }
  await supabase.from("shop_kyc").update({ reviewed_by: user.id, reviewed_at: now }).eq("shop_id", id);
  revalidatePath("/admin/shops");
  revalidatePath("/phones");
  redirect(`/admin/shops/${id}?ok=${decision}`);
}
