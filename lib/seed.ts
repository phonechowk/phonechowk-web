// DEMO DATA, used only when Supabase keys are not set.
// Shops, phone numbers and prices are made up for testing the layout.
import type { Brand, City, Listing, ListingStatus, Pta, ShopInfo } from "./types";

export const SEED_CITIES: City[] = [{ id: 1, name: "Thatta", slug: "thatta" }];

export const SEED_BRANDS: Brand[] = [
  { name: "Apple", slug: "apple" },
  { name: "Samsung", slug: "samsung" },
  { name: "Oppo", slug: "oppo" },
  { name: "Vivo", slug: "vivo" },
  { name: "Xiaomi", slug: "xiaomi" },
  { name: "Infinix", slug: "infinix" },
  { name: "Tecno", slug: "tecno" },
  { name: "Realme", slug: "realme" },
  { name: "Huawei", slug: "huawei" },
  { name: "Honor", slug: "honor" },
  { name: "Nokia", slug: "nokia" },
  { name: "Other", slug: "other" },
];

const shops: ShopInfo[] = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    name: "Demo Mobile Zone",
    slug: "demo-mobile-zone",
    area: "Main Bazaar, Thatta",
    phone: "03000000001",
    whatsapp: "03000000001",
    mapsUrl: null,
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    name: "Demo Phone Hub",
    slug: "demo-phone-hub",
    area: "Makli Road, Thatta",
    phone: "03000000002",
    whatsapp: null,
    mapsUrl: null,
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    name: "Demo Tech Point",
    slug: "demo-tech-point",
    area: "Bus Stand Road, Thatta",
    phone: "03000000003",
    whatsapp: "03000000003",
    mapsUrl: null,
  },
];

let n = 0;
function item(
  shop: number,
  brand: string,
  model: string,
  storageGb: number | null,
  ramGb: number | null,
  color: string,
  condition: number,
  batteryHealth: number | null,
  pta: Pta,
  pricePkr: number,
  status: ListingStatus,
  extra: { accessories?: string; warranty?: string; description?: string; lock?: Listing["networkLock"]; origin?: Listing["modelOrigin"]; checks?: Listing["checks"] } = {},
): Listing {
  n += 1;
  const day = String(30 - n).padStart(2, "0");
  return {
    id: `20000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    brand,
    brandSlug: brand.toLowerCase(),
    model,
    storageGb,
    ramGb,
    ramExtraGb: null,
    color,
    condition,
    batteryHealth,
    pta,
    networkLock: extra.lock ?? null,
    modelOrigin: extra.origin ?? null,
    checks: extra.checks ?? [],
    pricePkr,
    comparePricePkr: null,
    accessories: extra.accessories ?? null,
    warrantyNote: extra.warranty ?? null,
    description: extra.description ?? null,
    status,
    createdAt: `2026-11-${day}T10:00:00Z`,
    images: [],
    videoId: null,
    soldAt: status === "sold" ? new Date(Date.parse(`2026-11-${day}T10:00:00Z`) + 3 * 86400000).toISOString() : null,
    shop: shops[shop],
  };
}

const BASE_LISTINGS: Listing[] = [
  item(0, "Apple", "iPhone 13", 128, 4, "Midnight", 9, 88, "pta_approved", 118000, "active", {
    accessories: "Box and cable",
    warranty: "7 days checking warranty",
    lock: "factory_unlocked",
    origin: "hk",
    checks: ["box", "charger", "biometric", "screen"],
    description: "Clean phone, no scratches on screen. Face ID works. Original screen.",
  }),
  item(0, "Apple", "iPhone 12", 128, 4, "Blue", 8, 84, "pta_approved", 84000, "active", {
    accessories: "Cable only",
    description: "Light marks on the frame. Original screen and battery above 80 percent.",
  }),
  item(1, "Apple", "iPhone 11", 64, 4, "Black", 8, 79, "non_pta", 49500, "active", {
    lock: "jv",
    origin: "usa",
    checks: ["box"],
    description: "Non-PTA, works on all networks with the usual PTA tax if you need it.",
  }),
  item(2, "Samsung", "Galaxy A34", 128, 6, "Awesome Graphite", 9, 94, "pta_approved", 43000, "active", {
    accessories: "Box, charger",
    warranty: "1 month shop warranty",
  }),
  item(1, "Samsung", "Galaxy S21", 128, 8, "Phantom Gray", 8, 86, "pta_approved", 69000, "reserved", {
    description: "Reserved for a buyer. Ask the shop if the deal falls through.",
  }),
  item(2, "Oppo", "Reno 7", 128, 8, "Startrails Blue", 9, 92, "pta_approved", 39500, "active", {
    accessories: "Box, charger",
  }),
  item(0, "Oppo", "A57", 64, 4, "Glowing Black", 7, 81, "pta_approved", 20500, "active"),
  item(1, "Vivo", "V23", 128, 8, "Sunshine Gold", 8, 87, "pta_approved", 41000, "active", {
    description: "Colour-changing back panel. Selfie camera is excellent.",
  }),
  item(2, "Vivo", "Y21", 64, 4, "Metallic Blue", 7, 83, "pta_approved", 18500, "sold", {
    description: "Sold.",
  }),
  item(0, "Xiaomi", "Redmi Note 11", 128, 6, "Graphite Gray", 8, 85, "pta_approved", 29500, "active"),
  item(1, "Infinix", "Note 12", 128, 8, "Force Black", 9, 96, "pta_approved", 24500, "active", {
    accessories: "Box, charger",
  }),
  item(2, "Tecno", "Spark 10 Pro", 128, 8, "Pearl White", 6, 78, "pta_approved", 22000, "active"),
  item(0, "Realme", "9 Pro", 128, 6, "Aurora Green", 8, 90, "pta_approved", 31500, "sold", {
    description: "Sold.",
  }),
];

// A few demo phones show the "4+4 GB" RAM style and a discount, so the layout can be checked.
export const SEED_LISTINGS: Listing[] = BASE_LISTINGS.map((l) => {
  if (l.model === "Spark 10 Pro") return { ...l, ramExtraGb: 8, comparePricePkr: 25000 };
  if (l.model === "A57") return { ...l, ramExtraGb: 4, comparePricePkr: 23000 };
  if (l.model === "Note 12") return { ...l, comparePricePkr: 28000 };
  return l;
});
