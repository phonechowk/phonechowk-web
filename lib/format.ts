// Prices: "Rs 45,000"
export function formatPkr(n: number): string {
  return "Rs " + n.toLocaleString("en-US");
}

// RAM as buyers say it: "4 GB" or "4+4 GB" (real RAM plus extended RAM).
export function ramText(ram: number | null, extra: number | null): string {
  if (!ram) return "";
  return extra ? `${ram}+${extra} GB` : `${ram} GB`;
}

// Discount maths in ONE place, so every page shows the same numbers.
export function discount(price: number, compare: number | null): { percent: number; saves: number } | null {
  if (!compare || compare <= price) return null;
  const saves = compare - price;
  return { percent: Math.round((saves / compare) * 100), saves };
}

// Mobile numbers are stored as 03XXXXXXXXX. WhatsApp wants 92XXXXXXXXXX.
export function toIntl(number: string): string {
  const d = number.replace(/\D/g, "");
  if (d.startsWith("0")) return "92" + d.slice(1);
  return d;
}

export function waLink(number: string, text: string): string {
  return `https://wa.me/${toIntl(number)}?text=${encodeURIComponent(text)}`;
}

export function telLink(number: string): string {
  return `tel:+${toIntl(number)}`;
}

// Only allow normal web links (blocks javascript: and similar).
export function safeUrl(u?: string | null): string | null {
  if (!u) return null;
  try {
    const x = new URL(u);
    return x.protocol === "https:" || x.protocol === "http:" ? x.toString() : null;
  } catch {
    return null;
  }
}

// "Sold in 3 days": how long a sold phone took to sell, as a short line for buyers.
// Shown only for a believable time (listed, then sold within 30 days). Returns null otherwise.
export function soldInText(
  l: { status: string; createdAt: string; soldAt: string | null },
  words: { fast: string; one: string; many: string },
): string | null {
  if (l.status !== "sold" || !l.soldAt) return null;
  const ms = Date.parse(l.soldAt) - Date.parse(l.createdAt);
  if (!Number.isFinite(ms) || ms < 0) return null;
  const days = Math.floor(ms / 86400000);
  if (days > 30) return null;
  if (days < 1) return words.fast;
  return days === 1 ? words.one : words.many.replace("{n}", String(days));
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A phone not confirmed for this many days is hidden from buyers until the shop taps "Still available".
export const EXPIRY_DAYS = 30;
// How long a "Request a phone" stays active. Change this one number (for example to 30).
export const REQUEST_DAYS = 60;

// "09:00" -> "9:00 AM"
export function fmtTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

// Opening hours and "open now" in Pakistan time (UTC+5, no daylight saving).
export function shopHours(opens: string | null, closes: string | null, off: number | null, now = new Date()) {
  if (!opens || !closes) return null;
  const pk = new Date(now.getTime() + 5 * 3600000);
  const mins = pk.getUTCHours() * 60 + pk.getUTCMinutes();
  const toMin = (x: string) => Number(x.slice(0, 2)) * 60 + Number(x.slice(3, 5));
  const a = toMin(opens);
  const b = toMin(closes);
  const inside = a < b ? mins >= a && mins < b : mins >= a || mins < b; // closing after midnight
  return { from: fmtTime(opens), to: fmtTime(closes), off, openNow: off !== null && pk.getUTCDay() === off ? false : inside };
}
