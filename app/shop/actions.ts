"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { UUID_RE } from "@/lib/format";
import { createSessionClient } from "@/lib/session";
import { getShopContext, requireApprovedShop } from "@/lib/shopSession";
import {
  MAX_KYC_PHOTO_BYTES,
  MAX_LISTING_PHOTO_BYTES,
  MAX_PHOTOS,
  parseListingForm,
  parseProfileForm,
  parseShopForm,
  readImages,
  type CheckedImage,
} from "@/lib/shopForm";
import { hasSupabase } from "@/lib/supabase";

type Supa = Awaited<ReturnType<typeof createSessionClient>>;

// ---- login / logout -------------------------------------------------------------------------

export async function shopSignIn(formData: FormData) {
  if (!hasSupabase) redirect("/shop/login?error=setup");
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password || email.length > 200 || password.length > 200) redirect("/shop/login?error=1");
  // "Keep me signed in" ticked (default): stay logged in on this device. Unticked: log out when the browser closes.
  const keep = formData.get("keep") === "on";
  const jar = await cookies();
  if (keep) jar.delete("pc-session");
  else jar.set("pc-session", "browser", { path: "/", httpOnly: true, sameSite: "lax", secure: true });
  const supabase = await createSessionClient({ browserSession: !keep });
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/shop/login?error=1");
  // Team logins belong in the admin area, not in a shop.
  const { data: isAdmin } = await supabase.rpc("is_admin");
  redirect(isAdmin === true ? "/admin" : "/shop");
}

export async function shopSignOut() {
  if (hasSupabase) {
    const supabase = await createSessionClient();
    await supabase.auth.signOut();
  }
  redirect("/shop/login");
}

// ---- helpers --------------------------------------------------------------------------------

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

// Returns null on success, or the error text.
async function uploadTo(supabase: Supa, bucket: string, path: string, img: CheckedImage): Promise<string | null> {
  const body = new Blob([img.bytes as BlobPart], { type: img.type });
  const { error } = await supabase.storage.from(bucket).upload(path, body, { contentType: img.type, upsert: false });
  return error ? error.message || "upload error" : null;
}

// Go back to a page with a short code (the page turns it into words).
// `detail` is the database's own error text. It helps us find the cause. It never contains documents or photos.
function done(path: string, kind: "ok" | "err", code: string, detail?: string): never {
  revalidatePath("/shop");
  revalidatePath("/phones");
  const d = detail ? `&d=${encodeURIComponent(detail.slice(0, 160))}` : "";
  if (detail) console.error(`[shop] ${code}: ${detail.slice(0, 160)}`);
  redirect(`${path}?${kind}=${code}${d}`);
}

// ---- shop profile + documents ---------------------------------------------------------------

export async function saveShop(formData: FormData) {
  const { supabase, user, shop } = await getShopContext();
  const parsed = parseShopForm(formData);
  if (!parsed.ok) done("/shop/setup", "err", parsed.error);
  const input = parsed.value;

  const DOCS = [
    { field: "cnic_front", col: "cnic_front_path", label: "cnic-front", key: "cnic_front" },
    { field: "cnic_back", col: "cnic_back_path", label: "cnic-back", key: "cnic_back" },
    { field: "shop_photo", col: "shop_photo_path", label: "shop", key: "shop_photo" },
  ] as const;

  // Which documents did this shop already upload earlier?
  const { data: oldKyc } = shop
    ? await supabase.from("shop_kyc").select("cnic_front_path,cnic_back_path,shop_photo_path").eq("shop_id", shop.id).maybeSingle()
    : { data: null };
  const had = (oldKyc ?? {}) as Record<string, string | null>;

  const picked: Record<string, CheckedImage | undefined> = {};
  for (const d of DOCS) {
    const list = await readImages(formData, d.field, MAX_KYC_PHOTO_BYTES);
    if (!list || list.length > 1) done("/shop/setup", "err", `bad_${d.key}`);
    picked[d.field] = list[0];
    // Every document must exist: either uploaded now, or uploaded before.
    if (!list[0] && !had[d.col]) done("/shop/setup", "err", `doc_${d.key}`);
  }

  const row = {
    name: input.name,
    phone: input.phone,
    whatsapp: input.whatsapp,
    city_id: input.cityId,
    area: input.area,
    address: input.address,
    maps_url: input.mapsUrl,
  };

  let shopId = shop?.id;
  if (shop) {
    // A rejected shop that sends its details again goes back to "pending", so the admin sees it.
    const patch = shop.status === "rejected" ? { ...row, status: "pending", rejection_reason: null } : row;
    const { error } = await supabase.from("shops").update(patch).eq("id", shop.id);
    if (error) done("/shop/setup", "err", "save_shop", error.message);
  } else {
    const slug = `${slugify(input.name) || "shop"}-${randomUUID().slice(0, 5)}`;
    const { data, error } = await supabase
      .from("shops")
      .insert({ ...row, slug, owner_id: user.id })
      .select("id")
      .single();
    if (error || !data) done("/shop/setup", "err", "save_shop", error?.message);
    shopId = data.id as string;
  }

  // Documents go in the PRIVATE "kyc" bucket. We never log or print the files themselves.
  const paths: Record<string, string> = {};
  for (const d of DOCS) {
    const img = picked[d.field];
    if (!img) continue;
    const path = `${shopId}/${d.label}-${randomUUID()}.${img.ext}`;
    const failed = await uploadTo(supabase, "kyc", path, img);
    if (failed) done("/shop/setup", "err", `up_${d.key}`, failed);
    paths[d.col] = path;
  }
  if (Object.keys(paths).length > 0) {
    const { error } = await supabase
      .from("shop_kyc")
      .upsert({ shop_id: shopId, ...paths, submitted_at: new Date().toISOString() });
    if (error) done("/shop/setup", "err", "save_shop", error.message);
  }
  done("/shop", "ok", shop ? "saved" : "submitted");
}

// An approved shop edits its own public details: contact, area, about text, logo and opening hours.
export async function saveProfile(formData: FormData) {
  const { supabase, shop } = await requireApprovedShop();
  const parsed = parseProfileForm(formData);
  if (!parsed.ok) done("/shop/profile", "err", parsed.error);
  const v = parsed.value;

  const logos = await readImages(formData, "logo", MAX_LISTING_PHOTO_BYTES);
  if (!logos || logos.length > 1) done("/shop/profile", "err", "logo_bad");
  const { data: cur } = await supabase.from("shops").select("logo_path,slug").eq("id", shop.id).maybeSingle();
  const oldLogo = (cur?.logo_path as string | null) ?? null;

  let logoPath: string | null | undefined; // undefined = leave as it is
  if (logos[0]) {
    const path = `${shop.id}/logo-${randomUUID()}.${logos[0].ext}`;
    const failed = await uploadTo(supabase, "listing-images", path, logos[0]);
    if (failed) done("/shop/profile", "err", "logo_upload", failed);
    logoPath = path;
  } else if (formData.getAll("remove_logo").length > 0) {
    logoPath = null;
  }

  const patch: Record<string, unknown> = {
    phone: v.phone,
    whatsapp: v.whatsapp,
    area: v.area,
    address: v.address,
    maps_url: v.mapsUrl,
    about: v.about,
    opens_at: v.opensAt,
    closes_at: v.closesAt,
    weekly_off: v.opensAt ? v.weeklyOff : null,
  };
  if (logoPath !== undefined) patch.logo_path = logoPath;
  const { error } = await supabase.from("shops").update(patch).eq("id", shop.id);
  if (error) done("/shop/profile", "err", "save_shop", error.message);
  if (logoPath !== undefined && oldLogo) await supabase.storage.from("listing-images").remove([oldLogo]);
  if (cur?.slug) revalidatePath(`/shops/${cur.slug}`);
  done("/shop/profile", "ok", "saved");
}

// "Still available": the shop confirms the phone is still for sale, which keeps it visible for 30 more days.
export async function confirmListing(formData: FormData) {
  const { supabase, shop } = await requireApprovedShop();
  const id = String(formData.get("id") ?? "");
  if (!UUID_RE.test(id)) redirect("/shop");
  const { error } = await supabase
    .from("listings")
    .update({ last_confirmed_at: new Date().toISOString() })
    .eq("id", id)
    .eq("shop_id", shop.id);
  if (error) done("/shop", "err", "failed");
  revalidatePath(`/phones/${id}`);
  done("/shop", "ok", "confirmed");
}

// ---- phones ---------------------------------------------------------------------------------

async function saveImei(supabase: Supa, listingId: string, imei: string | null) {
  if (imei) await supabase.from("listing_private").upsert({ listing_id: listingId, imei });
  else await supabase.from("listing_private").delete().eq("listing_id", listingId);
}

export async function createListing(formData: FormData) {
  const { supabase, shop } = await requireApprovedShop();
  const parsed = parseListingForm(formData);
  if (!parsed.ok) done("/shop/phones/new", "err", parsed.error);
  const input = parsed.value;
  const images = await readImages(formData, "photos", MAX_LISTING_PHOTO_BYTES);
  if (!images) done("/shop/phones/new", "err", "bad_image");
  if (images.length > MAX_PHOTOS) done("/shop/phones/new", "err", "too_many");
  // No photo? Never throw the typed details away: save everything as a hidden draft instead.
  const wantPublish = formData.get("intent") === "publish";
  const publish = wantPublish && images.length > 0;

  // Save as a hidden draft first. It goes live only after the photos are safely uploaded.
  const { data, error } = await supabase
    .from("listings")
    .insert({
      shop_id: shop.id,
      brand_id: input.brandId,
      model: input.model,
      storage_gb: input.storageGb,
      ram_gb: input.ramGb,
      ram_extra_gb: input.ramExtraGb,
      compare_price_pkr: input.comparePkr,
      color: input.color,
      condition_score: input.condition,
      battery_health: input.battery,
      pta: input.pta,
      network_lock: input.networkLock,
      model_origin: input.modelOrigin,
      checks: input.checks,
      price_pkr: input.pricePkr,
      accessories: input.accessories,
      warranty_note: input.warranty,
      description: input.description,
      video_id: input.videoId,
      status: "draft",
    })
    .select("id")
    .single();
  if (error || !data) done("/shop/phones/new", "err", "save_phone", error?.message);
  const id = data.id as string;

  await saveImei(supabase, id, input.imei);

  let uploaded = 0;
  let upErr = "";
  for (const [i, img] of images.entries()) {
    const path = `${shop.id}/${id}/${randomUUID()}.${img.ext}`;
    const failed = await uploadTo(supabase, "listing-images", path, img);
    if (failed) { upErr = failed; break; }
    const { error: e2 } = await supabase.from("listing_images").insert({ listing_id: id, path, position: i });
    if (e2) { upErr = e2.message; break; }
    uploaded++;
  }
  if (uploaded < images.length) done(`/shop/phones/${id}`, "err", "upload_failed", upErr);

  if (publish) await supabase.from("listings").update({ status: "active", last_confirmed_at: new Date().toISOString() }).eq("id", id);
  if (wantPublish && !publish) done(`/shop/phones/${id}`, "ok", "draft_no_photo");
  done("/shop", "ok", publish ? "published" : "draft_saved");
}

export async function updateListing(formData: FormData) {
  const { supabase, shop } = await requireApprovedShop();
  const id = String(formData.get("id") ?? "");
  if (!UUID_RE.test(id)) redirect("/shop");
  const here = `/shop/phones/${id}`;

  const { data: current } = await supabase.from("listings").select("id,status").eq("id", id).eq("shop_id", shop.id).maybeSingle();
  if (!current) redirect("/shop");

  const parsed = parseListingForm(formData);
  if (!parsed.ok) done(here, "err", parsed.error);
  const input = parsed.value;
  const fresh = await readImages(formData, "photos", MAX_LISTING_PHOTO_BYTES);
  if (!fresh) done(here, "err", "bad_image");

  const { data: have } = await supabase.from("listing_images").select("id,path,position").eq("listing_id", id);
  const existing = (have ?? []) as { id: string; path: string; position: number }[];
  const removeIds = new Set(formData.getAll("remove").map(String).filter((v) => UUID_RE.test(v)));
  const toRemove = existing.filter((e) => removeIds.has(e.id));
  const keep = existing.filter((e) => !removeIds.has(e.id));
  if (keep.length + fresh.length > MAX_PHOTOS) done(here, "err", "too_many");
  const wantPublish = formData.get("intent") === "publish";
  const publish = wantPublish && keep.length + fresh.length > 0;

  if (toRemove.length) {
    await supabase.storage.from("listing-images").remove(toRemove.map((r) => r.path));
    await supabase.from("listing_images").delete().in("id", toRemove.map((r) => r.id));
  }
  let next = keep.reduce((m, e) => Math.max(m, e.position), -1) + 1;
  for (const img of fresh) {
    const path = `${shop.id}/${id}/${randomUUID()}.${img.ext}`;
    const failed = await uploadTo(supabase, "listing-images", path, img);
    if (failed) done(here, "err", "upload_failed", failed);
    const { error } = await supabase.from("listing_images").insert({ listing_id: id, path, position: next++ });
    if (error) done(here, "err", "upload_failed", error.message);
  }

  const patch: Record<string, unknown> = {
    brand_id: input.brandId,
    model: input.model,
    storage_gb: input.storageGb,
    ram_gb: input.ramGb,
    ram_extra_gb: input.ramExtraGb,
    compare_price_pkr: input.comparePkr,
    color: input.color,
    condition_score: input.condition,
    battery_health: input.battery,
    pta: input.pta,
    network_lock: input.networkLock,
    model_origin: input.modelOrigin,
    checks: input.checks,
    price_pkr: input.pricePkr,
    accessories: input.accessories,
    warranty_note: input.warranty,
    description: input.description,
    video_id: input.videoId,
    last_confirmed_at: new Date().toISOString(),
  };
  if (publish && current.status === "draft") patch.status = "active";
  const { error } = await supabase.from("listings").update(patch).eq("id", id).eq("shop_id", shop.id);
  if (error) done(here, "err", "save_phone", error.message);
  await saveImei(supabase, id, input.imei);
  revalidatePath(`/phones/${id}`);
  if (wantPublish && !publish) done(here, "ok", "draft_no_photo");
  done("/shop", "ok", "saved");
}

export async function setListingStatus(formData: FormData) {
  const { supabase, shop } = await requireApprovedShop();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!UUID_RE.test(id) || !["draft", "active", "reserved", "sold"].includes(status)) redirect("/shop");

  // A photo is needed only to take a HIDDEN draft live. Reserved, sold and "make available"
  // on a phone that is already live need no check.
  if (status === "active") {
    const { data: cur } = await supabase.from("listings").select("status").eq("id", id).eq("shop_id", shop.id).maybeSingle();
    if (cur?.status === "draft") {
      const { count } = await supabase.from("listing_images").select("*", { count: "exact", head: true }).eq("listing_id", id);
      if (!count) done("/shop", "err", "no_photo");
    }
  }
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("listings")
    .update({
      status,
      last_confirmed_at: now,
      reserved_at: status === "reserved" ? now : null,
      sold_at: status === "sold" ? now : null,
    })
    .eq("id", id)
    .eq("shop_id", shop.id);
  if (error) done("/shop", "err", "failed");
  revalidatePath(`/phones/${id}`);
  done("/shop", "ok", "updated");
}

export async function deleteListing(formData: FormData) {
  const { supabase, shop } = await requireApprovedShop();
  const id = String(formData.get("id") ?? "");
  if (!UUID_RE.test(id)) redirect("/shop");
  const { data: have } = await supabase.from("listing_images").select("path").eq("listing_id", id);
  const paths = ((have ?? []) as { path: string }[]).map((r) => r.path);
  if (paths.length) await supabase.storage.from("listing-images").remove(paths);
  const { error } = await supabase.from("listings").delete().eq("id", id).eq("shop_id", shop.id);
  if (error) done("/shop", "err", "failed");
  done("/shop", "ok", "deleted");
}
