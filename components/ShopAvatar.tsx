// The shop's logo, or (when the shop has none) a tile with the shop's initials.
function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = (words.length > 1 ? words.slice(0, 2).map((w) => w[0]) : [words[0]?.slice(0, 2) ?? "?"]).join("");
  return letters.toUpperCase();
}

export default function ShopAvatar({ name, url, size = 64 }: { name: string; url: string | null; size?: number }) {
  const box = "shrink-0 rounded-2xl border border-line";
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" width={size} height={size} style={{ width: size, height: size }} className={`${box} bg-soft object-cover`} />;
  }
  return (
    <div
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      className={`${box} grid place-items-center bg-soft font-extrabold text-link`}
    >
      {initials(name)}
    </div>
  );
}
