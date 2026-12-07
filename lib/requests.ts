import { CITY_COORDS, NEAR_KM, distanceKm } from "@/lib/pk-cities";
import { matchesAll } from "@/lib/search";

// Budget slider limits (PKR).
export const BUDGET_MIN = 5000;
export const BUDGET_MAX = 500000;
export const BUDGET_STEP = 1000;
export const STORAGES = [16, 32, 64, 128, 256, 512, 1024] as const;

export type PhoneRequest = {
  id: string;
  createdAt: string;
  brandId: number | null;
  brandName: string | null;
  model: string;
  storageGb: number | null;
  budgetMin: number;
  budgetMax: number;
  citySlug: string | null;
  cityName: string | null;
  whatsapp: string;
};

export type Candidate = {
  id: string;
  brandId: number;
  brand: string;
  model: string;
  storageGb: number | null;
  pricePkr: number;
  shopName: string;
  shopArea: string;
  citySlug: string | null;
};

function cityOk(want: string | null, have: string | null): boolean {
  if (!want) return true; // "any area"
  if (!have) return false;
  if (want === have) return true;
  const a = CITY_COORDS[want];
  const b = CITY_COORDS[have];
  return Boolean(a && b && distanceKm(a, b) <= NEAR_KM);
}

// Does this live phone fit what the customer asked for? Budget is the top price they gave.
export function fits(r: PhoneRequest, l: Candidate): boolean {
  if (l.pricePkr > r.budgetMax) return false;
  if (r.brandId !== null && l.brandId !== r.brandId) return false;
  if (r.storageGb !== null && l.storageGb !== r.storageGb) return false;
  if (!matchesAll(`${l.brand} ${l.model}`, r.model)) return false;
  return cityOk(r.citySlug, l.citySlug);
}

// "03001234567" -> "0300 1234567"
export const prettyMobile = (n: string) => (n.length === 11 ? `${n.slice(0, 4)} ${n.slice(4)}` : n);

// What the customer asked for, in one short line, e.g. "Apple iPhone 13, 128 GB".
export function wantText(r: Pick<PhoneRequest, "brandName" | "model" | "storageGb">): string {
  const base = r.brandName && !r.model.toLowerCase().includes(r.brandName.toLowerCase()) ? `${r.brandName} ${r.model}` : r.model;
  return r.storageGb ? `${base}, ${r.storageGb >= 1024 ? "1 TB" : `${r.storageGb} GB`}` : base;
}
