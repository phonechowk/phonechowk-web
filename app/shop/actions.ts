"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { UUID_RE } from "@/lib/format";
import { createSessionClient } from "@/lib/session";
import { getShopContext, requireApprovedShop } from "@/lib/shopSession";
import {
  MAX_KYC_PHOTO_BYTES,
  MAX_LISTING_PHOTO_BYTES,
  MAX_PHOTOS,
  parseListingForm,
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
  const supabase = await createSessionClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/shop/login?error=1");
  redirect("/shop");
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

async function uploadTo(supabase: Supa, bucket: string, path: string, img: CheckedImage): Promise<boolean> {
  const { error } = await supabase.storage.from(bucket).upload(path, img.bytes, { contentType: img.type, upsert: false });
  return !error;
}

function done(path: string, kind: "ok" | "err", code: string): never {
  revalidatePath("/shop");
  revalidatePath("/phones");
  redirect(`${path}?${kind}=${code}`);
}

// ---- shop profile + documents ---------------------------------------------------------------

export async function saveShop(formData: FormData) {
  const { supabase, user, shop } = await getShopContext();
  const input = parseShopForm(formData);
  if (!input) done("/shop/setup", "err", "bad_shop");

  const front = await readImages(formData, "cnic_front", MAX_KYC_PHOTO_BYTES);
  const back = await readImages(formData, "cnic_back", MAX_KYC_PHOTO_BYTES);
  const photo = await readImages(formData, "shop_photo", MAX_KYC_PHOTO_BYTES);
  if (!front || !back || !photo) done("/shop/setup", "err", "bad_image");
  if (front.length > 1 || back.length > 1 || photo.length > 1) done("/shop/setup", "err", "bad_image");
  if (!shop && (front.length === 0 || back.length === 0 || photo.length === 0)) done("/shop/setup", "err", "need_docs");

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
    const { error } = await supabase.from("shops").update(row).eq("id", shop.id);
    if (error) done("/shop/setup", "err", "failed");
  } else {
    const slug = `${slugify(input.name) || "shop"}-${randomUUID().slice(0, 5)}`;
    const { data, error } = await supabase
      .from("shops")
      .insert({ ...row, slug, owner_id: user.id })
      .select("id")
      .single();
    if (error || !data) done("/shop/setup", "err", "failed");
    shopId = data.id as string;
  }

  // Documents go in the PRIVATE "kyc" bucket. We never log or print them.
  const paths: Record<string, string> = {};
  const jobs: [string, CheckedImage | undefined, string][] = [
    ["cnic_front_path", front[0], "cnic-front"],
    ["cnic_back_path", back[0], "cnic-back"],
    ["shop_photo_path", photo[0], "shop"],
  ];
  for (const [col, img, label] of jobs) {
    if (!img) continue;
    const path = `${shopId}/${label}-${randomUUID()}.${img.ext}`;
    if (!(await uploadTo(supabase, "kyc", path, img))) done("/shop/setup", "err", "upload_failed");
    paths[col] = path;
  }
  if (Object.keys(paths).length > 0) {
    const { error } = await supabase
      .from("shop_kyc")
      .upsert({ shop_id: shopId, ...paths, submitted_at: new Date().toISOString() });
    if (error) done("/shop/setup", "err", "failed");
  }
  done("/shop", "ok", shop ? "saved" : "submitted");
}

// ---- phones ---------------------------------------------------------------------------------

async function saveImei(supabase: Supa, listingId: string, imei: string | null) {
  if (imei) await supabase.from("listing_private").upsert({ listing_id: listingId, imei });
  else await supabase.from("listing_private").delete().eq("listing_id", listingId);
}

export async function createListing(formData: FormData) {
  const { supabase, shop } = await requireApprovedShop();
  const input = parseListingForm(formData);
  if (!input) done("/shop/phones/new", "err", "bad_phone");
  const images = await readImages(formData, "photos", MAX_LISTING_PHOTO_BYTES);
  if (!images) done("/shop/phones/new", "err", "bad_image");
  if (images.length > MAX_PHOTOS) done("/shop/phones/new", "err", "too_many");
  const publish = formData.get("intent") === "publish";
  if (publish && images.length === 0) done("/shop/phones/new", "err", "no_photo");

  // Save as a hidden draft first. It goes live only after the photos are safely uploaded.
  const { data, error } = await supabase
    .from("listings")
    .insert({
      shop_id: shop.id,
      brand_id: input.brandId,
      model: input.model,
      storage_gb: input.storageGb,
      ram_gb: input.ramGb,
      color: input.color,
      condition_score: input.condition,
      battery_health: input.battery,
      pta: input.pta,
      price_pkr: input.pricePkr,
      accessories: input.accessories,
      warranty_note: input.warranty,
      description: input.description,
      status: "draft",
    })
    .select("id")
    .single();
  if (error || !data) done("/shop/phones/new", "err", "failed");
  const id = data.id as string;

  await saveImei(supabase, id, input.imei);

  let uploaded = 0;
  for (const [i, img] of images.entries()) {
    const path = `${shop.id}/${id}/${randomUUID()}.${img.ext}`;
    if (!(await uploadTo(supabase, "listing-images", path, img))) break;
    const { error: e2 } = await supabase.from("listing_images").insert({ listing_id: id, path, position: i });
    if (e2) break;
    uploaded++;
  }
  if (uploaded < images.length) done(`/shop/phones/${id}`, "err", "upload_failed");

  if (publish) await supabase.from("listings").update({ status: "active" }).eq("id", id);
  done("/shop", "ok", publish ? "published" : "draft_saved");
}

export async function updateListing(formData: FormData) {
  const { supabase, shop } = await requireApprovedShop();
  const id = String(formData.get("id") ?? "");
  if (!UUID_RE.test(id)) redirect("/shop");
  const here = `/shop/phones/${id}`;

  const { data: current } = await supabase.from("listings").select("id,status").eq("id", id).eq("shop_id", shop.id).maybeSingle();
  if (!current) redirect("/shop");

  const input = parseListingForm(formData);
  if (!input) done(here, "err", "bad_phone");
  const fresh = await readImages(formData, "photos", MAX_LISTING_PHOTO_BYTES);
  if (!fresh) done(here, "err", "bad_image");

  const { data: have } = await supabase.from("listing_images").select("id,path,position").eq("listing_id", id);
  const existing = (have ?? []) as { id: string; path: string; position: number }[];
  const removeIds = new Set(formData.getAll("remove").map(String).filter((v) => UUID_RE.test(v)));
  const toRemove = existing.filter((e) => removeIds.has(e.id));
  const keep = existing.filter((e) => !removeIds.has(e.id));
  if (keep.length + fresh.length > MAX_PHOTOS) done(here, "err", "too_many");
  const publish = formData.get("intent") === "publish";
  if (publish && keep.length + fresh.length === 0) done(here, "err", "no_photo");

  if (toRemove.length) {
    await supabase.storage.from("listing-images").remove(toRemove.map((r) => r.path));
    await supabase.from("listing_images").delete().in("id", toRemove.map((r) => r.id));
  }
  let next = keep.reduce((m, e) => Math.max(m, e.position), -1) + 1;
  for (const img of fresh) {
    const path = `${shop.id}/${id}/${randomUUID()}.${img.ext}`;
    if (!(await uploadTo(supabase, "listing-images", path, img))) done(here, "err", "upload_failed");
    const { error } = await supabase.from("listing_images").insert({ listing_id: id, path, position: next++ });
    if (error) done(here, "err", "upload_failed");
  }

  const patch: Record<string, unknown> = {
    brand_id: input.brandId,
    model: input.model,
    storage_gb: input.storageGb,
    ram_gb: input.ramGb,
    color: input.color,
    condition_score: input.condition,
    battery_health: input.battery,
    pta: input.pta,
    price_pkr: input.pricePkr,
    accessories: input.accessories,
    warranty_note: input.warranty,
    description: input.description,
  };
  if (publish && current.status === "draft") patch.status = "active";
  const { error } = await supabase.from("listings").update(patch).eq("id", id).eq("shop_id", shop.id);
  if (error) done(here, "err", "failed");
  await saveImei(supabase, id, input.imei);
  revalidatePath(`/phones/${id}`);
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
