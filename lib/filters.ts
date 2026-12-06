import { cleanQuery } from "./search";
import { LOCKS, ORIGINS, type Lock, type Origin } from "./phoneDetails";
import type { Filters, Pta, Sort } from "./types";

export const STORAGE_OPTIONS = [32, 64, 128, 256, 512];
export const RAM_OPTIONS = [2, 3, 4, 6, 8, 12, 16];
export const CONDITION_OPTIONS = [9, 8, 7, 6];
export const PTA_VALUES: Pta[] = ["pta_approved", "non_pta", "unknown"];
export const SORT_VALUES: Sort[] = ["newest", "price_asc", "price_desc"];

// Quick price ranges shown as pills. Change the numbers here to change the pills.
export const PRICE_PRESETS: { min?: number; max?: number }[] = [
  { max: 25000 },
  { min: 25000, max: 50000 },
  { min: 50000, max: 100000 },
  { min: 100000 },
];

type Raw = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

function int(v: string | string[] | undefined, lo: number, hi: number): number | undefined {
  const s = first(v);
  if (!s || !/^\d{1,8}$/.test(s)) return undefined;
  const n = Number(s);
  return n >= lo && n <= hi ? n : undefined;
}

// Everything from the address bar is untrusted, so each value is checked here
// on the server before it is used.
export function parseFilters(sp: Raw): Filters {
  const brandRaw = first(sp.brand);
  const cityRaw = first(sp.city);
  const ptaRaw = first(sp.pta) as Pta | undefined;
  const sortRaw = first(sp.sort) as Sort | undefined;
  const storage = int(sp.storage, 1, 4096);
  const ram = int(sp.ram, 1, 64);
  return {
    q: cleanQuery(sp.q),
    city: cityRaw && /^[a-z0-9-]{1,30}(,[a-z0-9-]{1,30}){0,5}$/.test(cityRaw) ? cityRaw : undefined,
    brand: brandRaw && /^[a-z0-9-]{1,30}$/.test(brandRaw) ? brandRaw : undefined,
    min: int(sp.min, 0, 10_000_000) || undefined,
    max: int(sp.max, 0, 10_000_000) || undefined,
    storage: storage && STORAGE_OPTIONS.includes(storage) ? storage : undefined,
    ram: ram && RAM_OPTIONS.includes(ram) ? ram : undefined,
    condition: int(sp.condition, 1, 10),
    pta: ptaRaw && PTA_VALUES.includes(ptaRaw) ? ptaRaw : undefined,
    lock: LOCKS.includes(first(sp.lock) as Lock) ? (first(sp.lock) as Lock) : undefined,
    origin: ORIGINS.includes(first(sp.origin) as Origin) ? (first(sp.origin) as Origin) : undefined,
    sort: sortRaw && SORT_VALUES.includes(sortRaw) ? sortRaw : "newest",
  };
}

// "city" can hold several cities, e.g. "thatta,makli" (the "All nearby" choice).
export function citySlugs(city?: string): string[] {
  return city && city !== "all" ? city.split(",") : [];
}

export function hasActiveFilters(f: Filters): boolean {
  return Boolean(f.q || f.city || f.brand || f.min || f.max || f.storage || f.ram || f.condition || f.pta || f.lock || f.origin || f.sort !== "newest");
}

// Change some filters and get the matching /phones address.
// A value of null removes that filter. Used by every pill (each pill is just a link).
type Patch = { [K in keyof Filters]?: Filters[K] | null };

export function buildHref(f: Filters, patch: Patch): string {
  const next: Record<string, string | number | undefined> = { ...f };
  for (const [key, value] of Object.entries(patch)) {
    next[key] = value === null ? undefined : (value as string | number | undefined);
  }
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(next)) {
    if (value === undefined || value === "") continue;
    if (key === "sort" && value === "newest") continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `/phones?${qs}` : "/phones";
}
