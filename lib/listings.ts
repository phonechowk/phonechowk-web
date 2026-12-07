import { cleanChecks, isLock, isOrigin } from "./phoneDetails";
import { getSupabase, hasSupabase, listingImageUrl } from "./supabase";
import { EXPIRY_DAYS } from "./format";
import { SEED_BRANDS, SEED_CITIES, SEED_LISTINGS } from "./seed";
import { dbLike, matchesAll, words } from "./search";
import type { Brand, City, Filters, Listing, ListingStatus, Pta, ShopProfile } from "./types";

const PUBLIC_STATUSES: ListingStatus[] = ["active", "reserved", "sold"];
// Live phones not confirmed for EXPIRY_DAYS are hidden from buyers. Sold phones stay as a record.
export const freshRule = () => `status.eq.sold,last_confirmed_at.gte.${new Date(Date.now() - EXPIRY_DAYS * 86400000).toISOString()}`;
const PAGE_LIMIT = 60;

// Note: IMEI is deliberately not selected anywhere. It is private (shop and admin only).
const SELECT = `
  id, model, storage_gb, ram_gb, ram_extra_gb, compare_price_pkr, color, condition_score, battery_health, pta, network_lock, model_origin, checks,
  price_pkr, accessories, warranty_note, description, video_id, status, created_at, sold_at,
  brands!inner(name, slug),
  shops!inner(id, name, slug, area, phone, whatsapp, maps_url, city_id, cities!inner(is_active)),
  listing_images(path, position)
`;

// Supabase returns nested rows whose exact shape depends on the query,
// so this one mapping function is the only place that touches them.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRow(row: any): Listing {
  const brand = Array.isArray(row.brands) ? row.brands[0] : row.brands;
  const shop = Array.isArray(row.shops) ? row.shops[0] : row.shops;
  const images = [...(row.listing_images ?? [])]
    .sort((a: { position: number }, b: { position: number }) => a.position - b.position)
    .map((i: { path: string }) => listingImageUrl(i.path));
  return {
    id: row.id,
    brand: brand.name,
    brandSlug: brand.slug,
    model: row.model,
    storageGb: row.storage_gb,
    ramGb: row.ram_gb,
    ramExtraGb: row.ram_extra_gb ?? null,
    comparePricePkr: row.compare_price_pkr ?? null,
    color: row.color,
    condition: row.condition_score,
    batteryHealth: row.battery_health,
    pta: row.pta as Pta,
    networkLock: isLock(row.network_lock) ? row.network_lock : null,
    modelOrigin: isOrigin(row.model_origin) ? row.model_origin : null,
    checks: cleanChecks(row.checks),
    pricePkr: row.price_pkr,
    accessories: row.accessories,
    warrantyNote: row.warranty_note,
    description: row.description,
    videoId: typeof row.video_id === "string" ? row.video_id : null,
    soldAt: typeof row.sold_at === "string" ? row.sold_at : null,
    status: row.status,
    createdAt: row.created_at,
    images,
    shop: {
      id: shop.id,
      name: shop.name,
      slug: shop.slug,
      area: shop.area,
      phone: shop.phone,
      whatsapp: shop.whatsapp,
      mapsUrl: shop.maps_url,
    },
  };
}

// Available and reserved phones first, sold ones last (they stay visible, marked as sold).
function soldLast(rows: Listing[]): Listing[] {
  const rank = (l: Listing) => (l.status === "sold" ? 1 : 0);
  return rows
    .map((l, i) => ({ l, i }))
    .sort((a, b) => rank(a.l) - rank(b.l) || a.i - b.i)
    .map((x) => x.l);
}

export async function getBrands(): Promise<Brand[]> {
  const sb = getSupabase();
  if (!sb) return SEED_BRANDS;
  const { data, error } = await sb.from("brands").select("name, slug").order("name");
  if (error) {
    console.error("brands query failed:", error.message);
    return [];
  }
  return data ?? [];
}

// Only active cities are shown. Admin turns a city on in /admin/catalog.
export async function getCities(): Promise<City[]> {
  const sb = getSupabase();
  if (!sb) return SEED_CITIES;
  const { data, error } = await sb.from("cities").select("id, name, slug").eq("is_active", true).order("name");
  if (error) {
    console.error("cities query failed:", error.message);
    return [];
  }
  return data ?? [];
}

export async function getListings(
  f: Filters,
  cityIds?: number[],
): Promise<{ rows: Listing[]; failed: boolean }> {
  const sb = getSupabase();

  if (!sb) {
    let rows = SEED_LISTINGS.filter(
      (l) =>
        (cityIds === undefined || cityIds.includes(SEED_CITIES[0].id)) &&
        (!f.q || matchesAll(`${l.brand} ${l.model} ${l.color ?? ""} ${l.storageGb ?? ""}gb ${l.ramGb ?? ""}gb ${l.ramGb ?? ""}+${l.ramExtraGb ?? ""}`, f.q)) &&
        (!f.brand || l.brandSlug === f.brand) &&
        (f.min === undefined || l.pricePkr >= f.min) &&
        (f.max === undefined || l.pricePkr <= f.max) &&
        (!f.storage || l.storageGb === f.storage) &&
        (!f.ram || l.ramGb === f.ram) &&
        (!f.condition || l.condition >= f.condition) &&
        (!f.pta || l.pta === f.pta) &&
        (!f.lock || l.networkLock === f.lock) &&
        (!f.origin || l.modelOrigin === f.origin),
    );
    rows = [...rows].sort((a, b) =>
      f.sort === "price_asc"
        ? a.pricePkr - b.pricePkr
        : f.sort === "price_desc"
          ? b.pricePkr - a.pricePkr
          : b.createdAt.localeCompare(a.createdAt),
    );
    return { rows: soldLast(rows), failed: false };
  }

  // Shops in a city that is switched OFF in admin are hidden from the public list.
  let q = sb.from("listings").select(SELECT).in("status", PUBLIC_STATUSES).or(freshRule()).eq("shops.cities.is_active", true);
  if (cityIds !== undefined) q = q.in("shops.city_id", cityIds);
  // Every typed word must match the model or the brand name.
  if (f.q) {
    for (const w of words(f.q)) {
      // "4+4" means 4 GB RAM plus 4 GB extended RAM.
      const pair = w.match(/^(\d{1,2})\+(\d{1,2})$/);
      if (pair) {
        q = q.eq("ram_gb", Number(pair[1])).eq("ram_extra_gb", Number(pair[2]));
        continue;
      }
      // "128" or "6gb" also matches storage or RAM.
      const num = w.match(/^(\d{1,4})(?:gb)?$/);
      const numCond = num ? `,storage_gb.eq.${num[1]},ram_gb.eq.${num[1]}` : "";
      const { data: hit } = await sb.from("brands").select("id").ilike("name", w.length >= 3 ? `%${w}%` : `${w}%`);
      const ids = (hit ?? []).map((b: { id: number }) => b.id);
      q = q.or((ids.length ? `${dbLike("model", w)},brand_id.in.(${ids.join(",")})` : dbLike("model", w)) + numCond);
    }
  }
  if (f.brand) q = q.eq("brands.slug", f.brand);
  if (f.min !== undefined) q = q.gte("price_pkr", f.min);
  if (f.max !== undefined) q = q.lte("price_pkr", f.max);
  if (f.storage) q = q.eq("storage_gb", f.storage);
  if (f.ram) q = q.eq("ram_gb", f.ram);
  if (f.condition) q = q.gte("condition_score", f.condition);
  if (f.pta) q = q.eq("pta", f.pta);
  if (f.lock) q = q.eq("network_lock", f.lock);
  if (f.origin) q = q.eq("model_origin", f.origin);
  q =
    f.sort === "price_asc"
      ? q.order("price_pkr", { ascending: true })
      : f.sort === "price_desc"
        ? q.order("price_pkr", { ascending: false })
        : q.order("created_at", { ascending: false });

  const { data, error } = await q.limit(PAGE_LIMIT);
  if (error) {
    console.error("listings query failed:", error.message);
    return { rows: [], failed: true };
  }
  return { rows: soldLast((data ?? []).map(mapRow)), failed: false };
}

// A shop's public page. Only APPROVED shops can be read (the database enforces this),
// so everyone on this page really is a verified shop.
export async function getShopProfile(slug: string): Promise<ShopProfile | null> {
  const sb = getSupabase();
  if (!sb) {
    const s = SEED_LISTINGS.find((l) => l.shop.slug === slug)?.shop;
    return s ? { ...s, address: null, city: "Thatta", since: null, about: null, logoUrl: null, opensAt: null, closesAt: null, weeklyOff: null } : null;
  }
  const { data, error } = await sb
    .from("shops")
    .select("id, name, slug, area, address, phone, whatsapp, maps_url, approved_at, about, logo_path, opens_at, closes_at, weekly_off, cities(name)")
    .eq("slug", slug)
    .eq("status", "approved")
    .maybeSingle();
  if (error || !data) {
    if (error) console.error("shop query failed:", error.message);
    return null;
  }
  const city = Array.isArray(data.cities) ? data.cities[0] : data.cities;
  return {
    id: data.id,
    name: data.name,
    slug: data.slug,
    area: data.area,
    address: data.address,
    city: city?.name ?? null,
    phone: data.phone,
    whatsapp: data.whatsapp,
    mapsUrl: data.maps_url,
    since: data.approved_at,
    about: data.about,
    logoUrl: data.logo_path ? listingImageUrl(data.logo_path) : null,
    opensAt: data.opens_at,
    closesAt: data.closes_at,
    weeklyOff: data.weekly_off,
  };
}

export async function getShopListings(shopId: string): Promise<Listing[]> {
  const sb = getSupabase();
  if (!sb) return soldLast(SEED_LISTINGS.filter((l) => l.shop.id === shopId));
  const { data, error } = await sb
    .from("listings")
    .select(SELECT)
    .eq("shop_id", shopId)
    .in("status", PUBLIC_STATUSES)
    .or(freshRule())
    .order("created_at", { ascending: false })
    .limit(PAGE_LIMIT);
  if (error) {
    console.error("shop listings query failed:", error.message);
    return [];
  }
  return soldLast((data ?? []).map(mapRow));
}

export async function getListing(id: string): Promise<Listing | null> {
  const sb = getSupabase();
  if (!sb) return SEED_LISTINGS.find((l) => l.id === id) ?? null;

  const { data, error } = await sb
    .from("listings")
    .select(SELECT)
    .eq("id", id)
    .in("status", PUBLIC_STATUSES)
    .or(freshRule())
    .maybeSingle();
  if (error) {
    console.error("listing query failed:", error.message);
    return null;
  }
  return data ? mapRow(data) : null;
}

// The phones a buyer saved, newest-saved first. Only phones that are still visible to buyers come back.
export async function getListingsByIds(ids: string[]): Promise<{ rows: Listing[]; failed: boolean }> {
  if (ids.length === 0) return { rows: [], failed: false };
  const sb = getSupabase();
  let rows: Listing[];
  if (!sb) {
    rows = SEED_LISTINGS.filter((l) => ids.includes(l.id));
  } else {
    const { data, error } = await sb
      .from("listings")
      .select(SELECT)
      .in("id", ids)
      .in("status", PUBLIC_STATUSES)
      .or(freshRule())
      .eq("shops.cities.is_active", true);
    if (error) {
      console.error("saved query failed:", error.message);
      return { rows: [], failed: true };
    }
    rows = (data ?? []).map(mapRow);
  }
  return { rows: ids.map((id) => rows.find((r) => r.id === id)).filter((r): r is Listing => Boolean(r)), failed: false };
}

export { hasSupabase };
