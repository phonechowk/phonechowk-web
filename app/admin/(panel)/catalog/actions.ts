"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/session";

// Letters, numbers, spaces and . + - only, 2 to 40 characters (covers "Galaxy S21 FE", "Redmi Note 11 Pro+").
const NAME_RE = /^[\p{L}\p{N} .+\-]{2,40}$/u;

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

// Every action checks again, on the server, that the person is an admin.
// (The database also refuses non-admins through Row Level Security.)
async function requireAdmin() {
  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data } = await supabase.rpc("is_admin");
  if (data !== true) redirect("/admin/catalog?err=no_access");
  return supabase;
}

// Go back to the catalog page with a short message code (the page turns the code into text).
function back(kind: "ok" | "err", code: string): never {
  revalidatePath("/admin/catalog");
  revalidatePath("/phones");
  redirect(`/admin/catalog?${kind}=${code}`);
}

function failCode(error: { code?: string }): string {
  return error.code === "23505" ? "exists" : "failed";
}

function toInt(v: FormDataEntryValue | null): number | null {
  const s = String(v ?? "");
  return /^\d{1,9}$/.test(s) ? Number(s) : null;
}

export async function addCity(formData: FormData) {
  const supabase = await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const slug = slugify(name);
  if (!NAME_RE.test(name) || !slug) back("err", "bad_name");
  // New cities start switched off. Turn one on when its first shops are ready.
  const { error } = await supabase.from("cities").insert({ name, slug, is_active: false });
  if (error) back("err", failCode(error));
  back("ok", "city_added");
}

export async function setCityActive(formData: FormData) {
  const supabase = await requireAdmin();
  const id = toInt(formData.get("id"));
  const active = formData.get("active") === "1";
  if (id === null) back("err", "failed");
  const { error } = await supabase.from("cities").update({ is_active: active }).eq("id", id);
  if (error) back("err", failCode(error));
  back("ok", active ? "city_on" : "city_off");
}

export async function addBrand(formData: FormData) {
  const supabase = await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const slug = slugify(name);
  if (!NAME_RE.test(name) || !slug) back("err", "bad_name");
  const { error } = await supabase.from("brands").insert({ name, slug });
  if (error) back("err", failCode(error));
  back("ok", "brand_added");
}

export async function addModel(formData: FormData) {
  const supabase = await requireAdmin();
  const brandId = toInt(formData.get("brand_id"));
  const name = String(formData.get("name") ?? "").trim();
  const slug = slugify(name);
  if (brandId === null) back("err", "failed");
  if (!NAME_RE.test(name) || !slug) back("err", "bad_name");
  const { error } = await supabase.from("models").insert({ brand_id: brandId, name, slug });
  if (error) back("err", failCode(error));
  back("ok", "model_added");
}

export async function removeModel(formData: FormData) {
  const supabase = await requireAdmin();
  const id = toInt(formData.get("id"));
  if (id === null) back("err", "failed");
  const { error } = await supabase.from("models").delete().eq("id", id);
  if (error) back("err", failCode(error));
  back("ok", "model_removed");
}
