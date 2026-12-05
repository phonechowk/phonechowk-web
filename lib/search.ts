// Search words typed by a visitor, shopkeeper or admin. Anything typed is untrusted:
// only letters, numbers, spaces, "-" and "+" (for 4+4) are kept, so it can never change a database command.
export function cleanQuery(raw: string | string[] | undefined): string | undefined {
  const s = (Array.isArray(raw) ? raw[0] : raw) ?? "";
  const cleaned = s
    .replace(/[^\p{L}\p{N}+\- ]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);
  return cleaned.length >= 2 ? cleaned : undefined;
}

// At most 4 words, each one must match ("galaxy a52" finds "Samsung Galaxy A52").
export function words(q: string): string[] {
  return q.toLowerCase().split(" ").filter(Boolean).slice(0, 4);
}

// Words of 3+ letters match anywhere ("phone" finds "iPhone"). Very short words must START a word,
// so "a" finds "A34" but not every phone with an "a" in "Samsung".
export function matchesAll(text: string, q: string): boolean {
  const t = text.toLowerCase();
  const tokens = t.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const num = (x: string) => x.replace(/gb$/, "");
  return words(q).every((w) => {
    // A number ("128", "6gb") must equal a number exactly: "8gb" must not match "128gb".
    if (/^\d{1,4}(gb)?$/.test(w)) return tokens.some((tok) => /^\d+(gb)?$/.test(tok) && num(tok) === num(w));
    return w.length >= 3 ? t.includes(w) : tokens.some((tok) => tok.startsWith(w));
  });
}

// The same rule written for the database (used in the "or" filter of a query).
export function dbLike(column: string, w: string): string {
  return w.length >= 3 ? `${column}.ilike.%${w}%` : `${column}.ilike.${w}%,${column}.ilike.% ${w}%`;
}
