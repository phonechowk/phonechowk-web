import Link from "next/link";
import Badge from "./Badge";
import PhoneArt from "./PhoneArt";
import { formatPkr } from "@/lib/format";
import { fmt, t } from "@/lib/strings";
import type { Listing } from "@/lib/types";

export default function ListingCard({ l }: { l: Listing }) {
  const sold = l.status === "sold";
  const name = `${l.brand} ${l.model}`;
  const specs = [
    l.storageGb ? fmt(t.filters.storageOption, { n: l.storageGb }) : null,
    l.ramGb ? fmt(t.listing.ram, { n: l.ramGb }) : null,
    l.color,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      href={`/phones/${l.id}`}
      className={`block overflow-hidden rounded-2xl border border-line bg-surface no-underline text-ink hover:border-brand ${sold ? "opacity-70" : ""}`}
    >
      <div className="relative aspect-[4/3]">
        {l.images[0] ? (
          // Plain <img> with lazy loading keeps pages light on slow mobile data.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={l.images[0]} alt={name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
        ) : (
          <PhoneArt label={t.listing.noPhoto} />
        )}
        {l.status !== "active" && (
          <div className="absolute left-3 top-3">
            <Badge tone="dark">{t.status[l.status]}</Badge>
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="m-0 text-lg font-bold leading-snug">{name}</h3>
        {specs && <p className="m-0 text-sm text-muted">{specs}</p>}
        <p className="mb-2 mt-2 text-xl font-extrabold">{formatPkr(l.pricePkr)}</p>
        <div className="mb-2 flex flex-wrap gap-1.5">
          <Badge tone="brand">{fmt(t.listing.conditionValue, { n: l.condition })}</Badge>
          <Badge>{t.pta[l.pta]}</Badge>
        </div>
        <p className="m-0 text-sm text-muted">
          {l.shop.name} &middot; {l.shop.area}
        </p>
      </div>
    </Link>
  );
}
