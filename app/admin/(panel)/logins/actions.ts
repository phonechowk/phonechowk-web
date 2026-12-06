"use server";

import { randomInt } from "node:crypto";
import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/session";
import { getServiceClient } from "@/lib/supabaseAdmin";

export type LoginState = {
  ok: boolean;
  mode?: "create" | "reset";
  email?: string;
  password?: string;
  err?: "nokey" | "bad_email" | "short_password" | "exists" | "notfound" | "is_admin" | "failed";
};

// No look-alike characters (0/O, 1/l/I), so a password typed from WhatsApp is easy to read.
const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makePassword(len = 10) {
  let out = "";
  for (let i = 0; i < len; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return out;
}

async function requireAdmin() {
  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data } = await supabase.rpc("is_admin");
  if (data !== true) redirect("/admin/login");
}

// Create a shopkeeper login, or set a new password for an existing one.
// The password is shown to the admin once and is never saved or logged by us.
export async function shopLogin(_prev: LoginState, formData: FormData): Promise<LoginState> {
  await requireAdmin();
  const mode = String(formData.get("mode")) === "reset" ? "reset" : "create";
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const typed = String(formData.get("password") ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) return { ok: false, mode, err: "bad_email" };
  if (typed && typed.length < 8) return { ok: false, mode, err: "short_password" };
  const password = typed || makePassword();

  const admin = getServiceClient();
  if (!admin) return { ok: false, mode, err: "nokey" };

  if (mode === "create") {
    const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) {
      const exists = /already|registered|exists/i.test(error.message);
      if (!exists) console.error(`[admin] create login failed: ${error.message.slice(0, 120)}`);
      return { ok: false, mode, err: exists ? "exists" : "failed" };
    }
    return { ok: true, mode, email, password };
  }

  // reset: find the user by email
  let userId: string | null = null;
  for (let page = 1; page <= 10 && !userId; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) return { ok: false, mode, err: "failed" };
    userId = data.users.find((u) => (u.email ?? "").toLowerCase() === email)?.id ?? null;
    if (data.users.length < 200) break;
  }
  if (!userId) return { ok: false, mode, err: "notfound" };
  // Admin accounts are never reset from here.
  const { data: adm } = await admin.from("admin_users").select("user_id").eq("user_id", userId).maybeSingle();
  if (adm) return { ok: false, mode, err: "is_admin" };
  const { error } = await admin.auth.admin.updateUserById(userId, { password });
  if (error) {
    console.error(`[admin] reset password failed: ${error.message.slice(0, 120)}`);
    return { ok: false, mode, err: "failed" };
  }
  return { ok: true, mode, email, password };
}
