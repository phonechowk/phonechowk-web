import Link from "next/link";
import Badge from "./Badge";
import PhoneArt from "./PhoneArt";
import { discount, formatPkr, ramText, soldInText } from "@/lib/format";
import SaveButton from "./SaveButton";
import { fmt, t } from "@/lib/strings";
import type { Listing } from "@/lib/types";

export default function ListingCard({ l }: { l: Listing }) {
  const sold = l.status === "sold";
  const name = `${l.brand} ${l.model}`;
  const soldIn = soldInText(l, t.listing.soldIn);
  const off = discount(l.pricePkr, l.comparePricePkr);
  const specs = [
    l.storageGb ? fmt(t.filters.storageOption, { n: l.storageGb }) : null,
    l.ramGb ? `${ramText(l.ramGb, l.ramExtraGb)} RAM` : null,
    l.color,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="relative">
    <Link
      href={`/phones/${l.id}`}
      className={`block overflow-hidden rounded-2xl border border-line bg-surface no-underline text-ink hover:border-brand ${sold ? "opacity-70" : ""}`}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-soft">
        {l.images[0] ? (
          // Plain <img> with lazy loading keeps pages light on slow mobile data.
          <>
            {/* Blurred copy fills the sides so the whole phone shows (no cropping) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={l.images[0]} alt="" aria-hidden="true" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-2xl" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={l.images[0]} alt={name} loading="lazy" decoding="async" className="relative h-full w-full object-contain" />
          </>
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
        <p className="mb-2 mt-2 flex flex-wrap items-baseline gap-x-2 text-xl font-extrabold">
          {formatPkr(l.pricePkr)}
          {off && <s className="text-sm font-normal text-muted">{formatPkr(l.comparePricePkr as number)}</s>}
        </p>
        <div className="mb-2 flex flex-wrap gap-1.5">
          {off && <Badge tone="dark">{fmt(t.listing.discountOff, { n: off.percent })}</Badge>}
          <Badge tone="brand">{fmt(t.listing.conditionValue, { n: l.condition })}</Badge>
          <Badge>{t.pta[l.pta]}</Badge>
          {l.networkLock && <Badge>{t.details.locks[l.networkLock]}</Badge>}
          {l.modelOrigin && l.modelOrigin !== "other" && <Badge>{fmt(t.details.originShort, { o: t.details.origins[l.modelOrigin] })}</Badge>}
        </div>
        {soldIn && <p className="m-0 mb-1 text-sm font-bold">{soldIn}</p>}
        <p className="m-0 text-sm text-muted">
          {l.shop.name} &middot; {l.shop.area}
        </p>
      </div>
    </Link>
    <div className="absolute right-1 top-1 z-10"><SaveButton id={l.id} name={name} price={l.pricePkr} /></div>
    </div>
  );
}
