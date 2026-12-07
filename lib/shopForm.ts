// Server-side checks for the shop forms. Pure functions (no database), so they are easy to test.
// The browser also checks, but never trust the browser: these run on the server.

import { youtubeId } from "@/lib/youtube";
import { safeUrl } from "@/lib/format";
import { CHECKS, isLock, isOrigin, type Check, type Lock, type Origin } from "@/lib/phoneDetails";

export const MAX_PHOTOS = 5;
export const MAX_LISTING_PHOTO_BYTES = 700_000; // each photo is made small in the browser first
export const MAX_KYC_PHOTO_BYTES = 1_000_000;

const PK_MOBILE = /^03[0-9]{9}$/;
const PTA = ["pta_approved", "non_pta", "unknown"] as const;

function text(v: FormDataEntryValue | null, max: number): string {
  return String(v ?? "").trim().replace(/\s+/g, " ").slice(0, max);
}
function multiline(v: FormDataEntryValue | null, max: number): string {
  return String(v ?? "").trim().slice(0, max);
}
function intIn(v: FormDataEntryValue | null, min: number, max: number): number | null {
  const s = String(v ?? "").trim();
  if (!/^\d{1,9}$/.test(s)) return null;
  const n = Number(s);
  return n >= min && n <= max ? n : null;
}
// Accepts "0300 1234567" or "0300-1234567" and returns 03001234567.
export function cleanMobile(v: FormDataEntryValue | null): string {
  return String(v ?? "").replace(/[\s-]/g, "");
}

export type ShopInput = {
  name: string;
  phone: string;
  whatsapp: string | null;
  cityId: number;
  area: string;
  address: string | null;
  mapsUrl: string | null;
};

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

export function parseShopForm(fd: FormData): Parsed<ShopInput> {
  const name = text(fd.get("name"), 60);
  const phone = cleanMobile(fd.get("phone"));
  const waRaw = cleanMobile(fd.get("whatsapp"));
  const cityId = intIn(fd.get("city_id"), 1, 32767);
  const area = text(fd.get("area"), 60);
  const address = text(fd.get("address"), 200);
  const mapsRaw = text(fd.get("maps_url"), 300);
  const bad = (error: string) => ({ ok: false as const, error });
  if (name.length < 2) return bad("shop_name");
  if (!PK_MOBILE.test(phone)) return bad("shop_phone");
  if (waRaw && !PK_MOBILE.test(waRaw)) return bad("shop_whatsapp");
  if (cityId === null) return bad("shop_city");
  if (area.length < 2) return bad("shop_area");
  if (mapsRaw && !safeUrl(mapsRaw)) return bad("shop_maps");
  return {
    ok: true,
    value: { name, phone, whatsapp: waRaw || null, cityId, area, address: address || null, mapsUrl: mapsRaw ? safeUrl(mapsRaw) : null },
  };
}

export type ListingInput = {
  brandId: number;
  model: string;
  storageGb: number | null;
  ramGb: number | null;
  ramExtraGb: number | null;
  color: string | null;
  condition: number;
  battery: number | null;
  pta: (typeof PTA)[number];
  networkLock: Lock | null;
  modelOrigin: Origin | null;
  checks: Check[];
  pricePkr: number;
  comparePkr: number | null;
  accessories: string | null;
  warranty: string | null;
  description: string | null;
  videoId: string | null;
  imei: string | null;
};

export function parseListingForm(fd: FormData): Parsed<ListingInput> {
  const brandId = intIn(fd.get("brand_id"), 1, 32767);
  const model = text(fd.get("model"), 60);
  const condition = intIn(fd.get("condition"), 1, 10);
  const pricePkr = intIn(fd.get("price"), 1, 100_000_000);
  const pta = String(fd.get("pta") ?? "unknown") as (typeof PTA)[number];
  const bad = (error: string) => ({ ok: false as const, error });
  if (brandId === null) return bad("ph_brand");
  if (model.length < 2) return bad("ph_model");
  if (condition === null) return bad("ph_condition");
  if (pricePkr === null) return bad("ph_price");
  if (!PTA.includes(pta)) return bad("ph_pta");

  const storageRaw = String(fd.get("storage") ?? "");
  const ramRaw = String(fd.get("ram") ?? "");
  const batteryRaw = String(fd.get("battery") ?? "").trim();
  const imeiRaw = String(fd.get("imei") ?? "").replace(/\s/g, "");
  const storageGb = storageRaw ? intIn(storageRaw, 1, 4096) : null;
  const ramGb = ramRaw ? intIn(ramRaw, 1, 64) : null;
  const extraRaw = String(fd.get("ram_extra") ?? "");
  const ramExtraGb = extraRaw ? intIn(extraRaw, 1, 64) : null;
  const compareRaw = String(fd.get("compare_price") ?? "").trim();
  const comparePkr = compareRaw ? intIn(compareRaw, 1, 100_000_000) : null;
  const battery = batteryRaw ? intIn(batteryRaw, 1, 100) : null;
  if (storageRaw && storageGb === null) return bad("ph_storage");
  if (ramRaw && ramGb === null) return bad("ph_ram");
  if (extraRaw && (ramExtraGb === null || !ramGb)) return bad("ph_ram_extra");
  // The earlier price must be higher than the price, and at most 90% off (so it stays believable).
  if (compareRaw && (comparePkr === null || comparePkr <= pricePkr || pricePkr < comparePkr * 0.1)) return bad("ph_compare");
  if (batteryRaw && battery === null) return bad("ph_battery");
  if (imeiRaw && !/^[0-9]{15}$/.test(imeiRaw)) return bad("ph_imei");
  const videoRaw = String(fd.get("video_url") ?? "").trim();
  const videoId = youtubeId(videoRaw);
  if (videoRaw && !videoId) return bad("ph_video");

  return { ok: true, value: {
    brandId,
    model,
    storageGb,
    ramGb,
    ramExtraGb,
    color: text(fd.get("color"), 30) || null,
    condition,
    battery,
    pta,
    networkLock: isLock(fd.get("network_lock")) ? (fd.get("network_lock") as Lock) : null,
    modelOrigin: isOrigin(fd.get("model_origin")) ? (fd.get("model_origin") as Origin) : null,
    checks: CHECKS.filter((c) => fd.getAll("checks").includes(c)),
    pricePkr,
    comparePkr,
    accessories: text(fd.get("accessories"), 150) || null,
    warranty: text(fd.get("warranty"), 100) || null,
    description: multiline(fd.get("description"), 1000) || null,
    videoId,
    imei: imeiRaw || null,
  } };
}

// Look at the first bytes of a file to see what it really is (the file name can lie).
export function detectImage(bytes: Uint8Array): { ext: "jpg" | "png" | "webp"; type: string } | null {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { ext: "png", type: "image/png" };
  if (
    bytes.length > 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  )
    return { ext: "webp", type: "image/webp" };
  return null;
}

export type CheckedImage = { bytes: Uint8Array; ext: string; type: string };

// Reads the uploaded files of one form field and checks type and size. Returns null if any file is bad.
export async function readImages(fd: FormData, field: string, maxBytes: number): Promise<CheckedImage[] | null> {
  const out: CheckedImage[] = [];
  for (const v of fd.getAll(field)) {
    if (typeof v === "string" || v.size === 0) continue; // empty file box
    if (v.size > maxBytes) return null;
    const bytes = new Uint8Array(await v.arrayBuffer());
    const kind = detectImage(bytes);
    if (!kind) return null;
    out.push({ bytes, ext: kind.ext, type: kind.type });
  }
  return out;
}

export type ProfileInput = {
  phone: string;
  whatsapp: string | null;
  area: string;
  address: string | null;
  mapsUrl: string | null;
  about: string | null;
  opensAt: string | null;
  closesAt: string | null;
  weeklyOff: number | null;
};

const HHMM = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

// The fields an approved shop may change itself. Name, city and documents are checked by the admin, so they are not here.
export function parseProfileForm(fd: FormData): Parsed<ProfileInput> {
  const phone = cleanMobile(fd.get("phone"));
  const waRaw = cleanMobile(fd.get("whatsapp"));
  const area = text(fd.get("area"), 60);
  const address = text(fd.get("address"), 200);
  const mapsRaw = text(fd.get("maps_url"), 300);
  const about = multiline(fd.get("about"), 300);
  const opens = String(fd.get("opens_at") ?? "").trim();
  const closes = String(fd.get("closes_at") ?? "").trim();
  const offRaw = String(fd.get("weekly_off") ?? "").trim();
  const bad = (error: string) => ({ ok: false as const, error });
  if (!PK_MOBILE.test(phone)) return bad("shop_phone");
  if (waRaw && !PK_MOBILE.test(waRaw)) return bad("shop_whatsapp");
  if (area.length < 2) return bad("shop_area");
  if (mapsRaw && !safeUrl(mapsRaw)) return bad("shop_maps");
  if ((opens && !HHMM.test(opens)) || (closes && !HHMM.test(closes)) || Boolean(opens) !== Boolean(closes)) return bad("profile_hours");
  return {
    ok: true,
    value: {
      phone,
      whatsapp: waRaw || null,
      area,
      address: address || null,
      mapsUrl: mapsRaw ? safeUrl(mapsRaw) : null,
      about: about || null,
      opensAt: opens || null,
      closesAt: closes || null,
      weeklyOff: intIn(offRaw, 0, 6),
    },
  };
}
