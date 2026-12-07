import type { SupabaseClient } from "@supabase/supabase-js";

export type LogEntry = {
  action: string;
  type: "shop" | "listing" | "report" | "login" | "request";
  id?: string;
  label?: string;
  detail?: string;
};

// Write one line in the admin activity log. It never stops the real action if it fails.
export async function logAdmin(supabase: SupabaseClient, user: { id: string; email?: string | null }, e: LogEntry) {
  try {
    const { error } = await supabase.from("admin_log").insert({
      admin_id: user.id,
      admin_email: user.email ?? null,
      action: e.action,
      target_type: e.type,
      target_id: e.id ?? null,
      target_label: e.label?.slice(0, 120) ?? null,
      detail: e.detail?.slice(0, 300) ?? null,
    });
    if (error) console.error(`[admin-log] ${error.message.slice(0, 120)}`);
  } catch (err) {
    console.error(`[admin-log] ${(err as Error).message.slice(0, 120)}`);
  }
}
