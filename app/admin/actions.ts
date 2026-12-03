"use server";

import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/session";
import { hasSupabase } from "@/lib/supabase";

export async function signIn(formData: FormData) {
  if (!hasSupabase) redirect("/admin/login?error=setup");
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password || email.length > 200 || password.length > 200) redirect("/admin/login?error=1");

  const supabase = await createSessionClient();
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
