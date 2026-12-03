import type { Filters, Pta, Sort } from "./types";

export const STORAGE_OPTIONS = [32, 64, 128, 256, 512];
export const CONDITION_OPTIONS = [9, 8, 7, 6, 5];
const PTA_VALUES: Pta[] = ["pta_approved", "non_pta", "unknown"];
const SORT_VALUES: Sort[] = ["newest", "price_asc", "price_desc"];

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
  const ptaRaw = first(sp.pta) as Pta | undefined;
  const sortRaw = first(sp.sort) as Sort | undefined;
  const storage = int(sp.storage, 1, 4096);
  return {
    brand: brandRaw && /^[a-z0-9-]{1,30}$/.test(brandRaw) ? brandRaw : undefined,
    min: int(sp.min, 0, 10_000_000),
    max: int(sp.max, 0, 10_000_000),
    storage: storage && STORAGE_OPTIONS.includes(storage) ? storage : undefined,
    condition: int(sp.condition, 1, 10),
    pta: ptaRaw && PTA_VALUES.includes(ptaRaw) ? ptaRaw : undefined,
    sort: sortRaw && SORT_VALUES.includes(sortRaw) ? sortRaw : "newest",
  };
}

export function hasActiveFilters(f: Filters): boolean {
  return Boolean(f.brand || f.min || f.max || f.storage || f.condition || f.pta || f.sort !== "newest");
}
