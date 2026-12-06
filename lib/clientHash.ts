import { createHash } from "node:crypto";

// A scrambled fingerprint of the visitor's address, used only to count per visitor (spam limits,
// one view per visitor). The address itself is never stored. Optional: set IP_HASH_SALT in Vercel.
export function ipHash(h: Headers): string | null {
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "";
  if (!ip) return null;
  const salt = process.env.IP_HASH_SALT ?? "phonechowk";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}
