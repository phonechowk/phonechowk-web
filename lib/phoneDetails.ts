// Extra phone details, mostly used for iPhones: network lock, where the model comes from, and tick marks.
// The words buyers see live in lib/strings.ts (t.details). Add a new value here AND in the SQL check.

export const LOCKS = ["factory_unlocked", "jv"] as const;
export const ORIGINS = ["hk", "usa", "uae", "japan", "pakistan", "china", "other"] as const;
export const CHECKS = ["box", "charger", "bill", "biometric", "screen", "warranty", "sealed"] as const;

export type Lock = (typeof LOCKS)[number];
export type Origin = (typeof ORIGINS)[number];
export type Check = (typeof CHECKS)[number];

export const isLock = (v: unknown): v is Lock => LOCKS.includes(v as Lock);
export const isOrigin = (v: unknown): v is Origin => ORIGINS.includes(v as Origin);
export const cleanChecks = (v: unknown): Check[] => (Array.isArray(v) ? CHECKS.filter((c) => v.includes(c)) : []);
