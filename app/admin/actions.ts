"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/session";
import { hasSupabase } from "@/lib/supabase";

export async function signIn(formData: FormData) {
  if (!hasSupabase) redirect("/admin/login?error=setup");
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password || email.length > 200 || password.length > 200) redirect("/admin/login?error=1");

  // "Keep me signed in" ticked (default): stay logged in on this device. Unticked: log out when the browser closes.
  const keep = formData.get("keep") === "on";
  const jar = await cookies();
  if (keep) jar.delete("pc-session");
  else jar.set("pc-session", "browser", { path: "/", httpOnly: true, sameSite: "lax", secure: true });
  const supabase = await createSessionClient({ browserSession: !keep });
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/admin/login?error=1");
  redirect("/admin");
}

export async function signOut() {
  if (hasSupabase) {
    const supabase = await createSessionClient();
    await supabase.auth.signOut();
  }
  redirect("/admin/login");
}
