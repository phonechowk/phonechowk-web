"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { logAdmin } from "@/lib/adminLog";
import { UUID_RE } from "@/lib/format";
import { MAX_KYC_PHOTO_BYTES, parseProfileForm, parseShopForm, readImages } from "@/lib/shopForm";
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
  const { data: before } = await supabase.from("shops").select("name,status").eq("id", id).maybeSingle();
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
  await logAdmin(supabase, user, { action: `shop_${decision}`, type: "shop", id, label: before?.name, detail: [before?.status ? `Was ${before.status}.` : "", reason].filter(Boolean).join(" ") });
  revalidatePath("/admin/shops");
  revalidatePath("/phones");
  redirect(`/admin/shops/${id}?ok=${decision}`);
}

// The admin changes a shop's details (including name and city) and may replace its documents.
export async function adminSaveShop(formData: FormData) {
  const { supabase, user } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!UUID_RE.test(id)) redirect("/admin/shops?err=bad_request");
  const here = `/admin/shops/${id}/edit`;
  const fail = (code: string, detail?: string): never => {
    if (detail) console.error(`[admin] edit shop ${code}: ${detail.slice(0, 160)}`);
    redirect(`${here}?err=${code}${detail ? `&d=${encodeURIComponent(detail.slice(0, 160))}` : ""}`);
  };

  const core = parseShopForm(formData);
  if (!core.ok) return fail(core.error);
  const extra = parseProfileForm(formData);
  if (!extra.ok) return fail(extra.error);
  const c = core.value;
  const e = extra.value;

  const DOCS = [
    { field: "cnic_front", col: "cnic_front_path", label: "cnic-front" },
    { field: "cnic_back", col: "cnic_back_path", label: "cnic-back" },
    { field: "shop_photo", col: "shop_photo_path", label: "shop" },
  ] as const;
  const { data: oldKyc } = await supabase.from("shop_kyc").select("cnic_front_path,cnic_back_path,shop_photo_path").eq("shop_id", id).maybeSingle();
  const had = (oldKyc ?? {}) as Record<string, string | null>;

  const { data: changed, error } = await supabase
    .from("shops")
    .update({
      name: c.name,
      phone: c.phone,
      whatsapp: c.whatsapp,
      city_id: c.cityId,
      area: c.area,
      address: c.address,
      maps_url: c.mapsUrl,
      about: e.about,
      opens_at: e.opensAt,
      closes_at: e.closesAt,
      weekly_off: e.opensAt ? e.weeklyOff : null,
    })
    .eq("id", id)
    .select("slug");
  if (error || !changed?.length) return fail("save_shop", error?.message ?? "No row was changed.");

  // New documents go in the PRIVATE "kyc" bucket. Old files are removed only after the new ones are saved.
  const paths: Record<string, string> = {};
  const replaced: string[] = [];
  for (const d of DOCS) {
    const list = await readImages(formData, d.field, MAX_KYC_PHOTO_BYTES);
    if (!list || list.length > 1) return fail(`bad_${d.field}`);
    const img = list[0];
    if (!img) continue;
    const path = `${id}/${d.label}-${randomUUID()}.${img.ext}`;
    const { error: upErr } = await supabase.storage
      .from("kyc")
      .upload(path, new Blob([img.bytes as BlobPart], { type: img.type }), { contentType: img.type, upsert: false });
    if (upErr) return fail(`up_${d.field}`, upErr.message);
    paths[d.col] = path;
    if (had[d.col]) replaced.push(had[d.col] as string);
  }
  if (Object.keys(paths).length > 0) {
    const { error: kErr } = await supabase
      .from("shop_kyc")
      .upsert({ shop_id: id, ...paths, reviewed_by: user.id, reviewed_at: new Date().toISOString() });
    if (kErr) return fail("save_shop", kErr.message);
    if (replaced.length) await supabase.storage.from("kyc").remove(replaced);
  }
  await logAdmin(supabase, user, { action: "shop_edited", type: "shop", id, label: c.name, detail: Object.keys(paths).length ? `Replaced documents: ${Object.keys(paths).join(", ")}` : undefined });
  revalidatePath("/admin/shops");
  revalidatePath(`/shops/${changed[0].slug}`);
  revalidatePath("/phones");
  redirect(`/admin/shops/${id}?ok=edited`);
}
