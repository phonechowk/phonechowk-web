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
  return supabase;
}

function back(fd: FormData, fallback: string) {
  const to = String(fd.get("back") ?? "");
  return to.startsWith("/admin/") ? to : fallback;
}

function joinQ(url: string, key: string, val: string) {
  return `${url}${url.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(val)}`;
}

// Take a listing off the site. It is kept in the database (status "removed"), the shop cannot bring it back.
export async function removeListing(formData: FormData) {
  const supabase = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const to = back(formData, "/admin/listings");
  if (!UUID_RE.test(id)) redirect(joinQ(to, "err", "bad_request"));
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 300);
  const { data, error } = await supabase
    .from("listings")
    .update({ status: "removed", removed_reason: reason || null })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) {
    console.error(`[admin] remove failed: ${(error?.message ?? "no row").slice(0, 160)}`);
    redirect(joinQ(to, "err", "failed"));
  }
  // A removed listing also closes its open reports.
  await supabase.from("reports").update({ resolved: true }).eq("listing_id", id);
  revalidatePath("/phones");
  revalidatePath(`/phones/${id}`);
  revalidatePath("/admin/reports");
  redirect(joinQ(to, "ok", "removed"));
}

// Put a removed listing back as a hidden draft (the shop can then check it and publish again).
export async function restoreListing(formData: FormData) {
  const supabase = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const to = back(formData, "/admin/listings?status=removed");
  if (!UUID_RE.test(id)) redirect(joinQ(to, "err", "bad_request"));
  const { data, error } = await supabase
    .from("listings")
    .update({ status: "draft", removed_reason: null })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) redirect(joinQ(to, "err", "failed"));
  revalidatePath("/admin/listings");
  redirect(joinQ(to, "ok", "restored"));
}

// Mark a report as checked (nothing wrong), or open it again.
export async function resolveReport(formData: FormData) {
  const supabase = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const to = back(formData, "/admin/reports");
  if (!UUID_RE.test(id)) redirect(joinQ(to, "err", "bad_request"));
  const resolved = String(formData.get("resolved") ?? "1") === "1";
  const { data, error } = await supabase.from("reports").update({ resolved }).eq("id", id).select("id");
  if (error || !data?.length) redirect(joinQ(to, "err", "failed"));
  revalidatePath("/admin/reports");
  redirect(joinQ(to, "ok", resolved ? "resolved" : "reopened"));
}
