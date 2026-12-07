import type { Check, Lock, Origin } from "./phoneDetails";

export type Pta = "pta_approved" | "non_pta" | "unknown";
export type ListingStatus = "active" | "reserved" | "sold";
export type Sort = "newest" | "price_asc" | "price_desc";

export interface ShopInfo {
  id: string;
  name: string;
  slug: string;
  area: string;
  phone: string; // 03XXXXXXXXX
  whatsapp: string | null; // 03XXXXXXXXX
  mapsUrl: string | null;
}

export interface Listing {
  id: string;
  brand: string;
  brandSlug: string;
  model: string;
  storageGb: number | null;
  ramGb: number | null;
  ramExtraGb: number | null; // extended (virtual) RAM, like the second 4 in 4+4
  color: string | null;
  condition: number; // 1 to 10
  batteryHealth: number | null; // 1 to 100
  pta: Pta;
  networkLock: Lock | null;
  modelOrigin: Origin | null;
  checks: Check[];
  pricePkr: number;
  comparePricePkr: number | null; // the earlier price, for showing a discount
  accessories: string | null;
  warrantyNote: string | null;
  description: string | null;
  videoId: string | null;
  soldAt: string | null;
  status: ListingStatus;
  createdAt: string;
  images: string[]; // full public URLs, in order
  shop: ShopInfo;
}

export interface ShopProfile {
  id: string;
  name: string;
  slug: string;
  area: string;
  address: string | null;
  city: string | null;
  phone: string;
  whatsapp: string | null;
  mapsUrl: string | null;
  since: string | null; // when the shop was approved
  about: string | null;
  logoUrl: string | null;
  opensAt: string | null;
  closesAt: string | null;
  weeklyOff: number | null;
}

export interface Brand {
  name: string;
  slug: string;
}

export interface City {
  id: number;
  name: string;
  slug: string;
}

export interface Filters {
  q?: string;
  city?: string;
  brand?: string;
  min?: number;
  max?: number;
  storage?: number;
  ram?: number;
  condition?: number;
  pta?: Pta;
  lock?: Lock;
  origin?: Origin;
  sort: Sort;
}
