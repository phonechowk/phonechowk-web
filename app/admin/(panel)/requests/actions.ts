"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAdmin } from "@/lib/adminLog";
import { REQUEST_DAYS, UUID_RE } from "@/lib/format";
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

const HERE = "/admin/requests";
const go = (key: "ok" | "err", val: string): never => redirect(`${HERE}?${key}=${val}`);

// "I sent the WhatsApp message for this phone": it leaves the "to send" list.
export async function markSent(formData: FormData) {
  const { supabase, user } = await requireAdmin();
  const requestId = String(formData.get("request") ?? "");
  const listingId = String(formData.get("listing") ?? "");
  if (!UUID_RE.test(requestId) || !UUID_RE.test(listingId)) go("err", "bad_request");
  const { error } = await supabase.from("request_notified").upsert({ request_id: requestId, listing_id: listingId, admin_id: user.id });
  if (error) {
    console.error(`[admin] mark sent failed: ${error.message.slice(0, 120)}`);
    go("err", "failed");
  }
  await logAdmin(supabase, user, { action: "request_notified", type: "request", id: requestId });
  revalidatePath(HERE);
  go("ok", "sent");
}

export async function closeRequest(formData: FormData) {
  const { supabase, user } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!UUID_RE.test(id)) go("err", "bad_request");
  const { error } = await supabase.from("phone_requests").update({ status: "closed" }).eq("id", id);
  if (error) go("err", "failed");
  await logAdmin(supabase, user, { action: "request_closed", type: "request", id });
  revalidatePath(HERE);
  go("ok", "closed");
}

export async function deleteRequest(formData: FormData) {
  const { supabase, user } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!UUID_RE.test(id)) go("err", "bad_request");
  const { error } = await supabase.from("phone_requests").delete().eq("id", id);
  if (error) go("err", "failed");
  await logAdmin(supabase, user, { action: "request_deleted", type: "request", id });
  revalidatePath(HERE);
  go("ok", "deleted");
}

// Remove requests older than REQUEST_DAYS (their WhatsApp numbers go with them).
export async function purgeExpired() {
  const { supabase, user } = await requireAdmin();
  const cutoff = new Date(Date.now() - REQUEST_DAYS * 86400000).toISOString();
  const { error } = await supabase.from("phone_requests").delete().lt("created_at", cutoff);
  if (error) go("err", "failed");
  await logAdmin(supabase, user, { action: "requests_purged", type: "request", detail: `older than ${REQUEST_DAYS} days` });
  revalidatePath(HERE);
  go("ok", "purged");
}
