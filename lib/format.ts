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

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
