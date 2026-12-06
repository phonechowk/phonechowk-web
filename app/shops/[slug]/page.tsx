import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Badge from "@/components/Badge";
import ListingCard from "@/components/ListingCard";
import { getOrigin } from "@/lib/origin";
import { safeUrl, shopHours, telLink, waLink } from "@/lib/format";
import { getShopListings, getShopProfile, hasSupabase } from "@/lib/listings";
import { fmt, t } from "@/lib/strings";

type Params = Promise<{ slug: string }>;
const SLUG_RE = /^[a-z0-9-]{1,60}$/;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const shop = SLUG_RE.test(slug) ? await getShopProfile(slug) : null;
  if (!shop) return { title: t.errors.notFoundTitle };
  return {
    title: `${shop.name}, verified used phone shop`,
    description: `${shop.name} in ${shop.area}${shop.city ? `, ${shop.city}` : ""}. Verified shop on PhoneChowk.`,
  };
}

export default async function ShopPage({ params }: { params: Params }) {
  const { slug } = await params;
  if (!SLUG_RE.test(slug)) notFound();
  const shop = await getShopProfile(slug);
  if (!shop) notFound();

  const listings = await getShopListings(shop.id);
  const available = listings.filter((l) => l.status !== "sold").length;
  const contact = shop.whatsapp ?? shop.phone;
  const shopUrl = `${await getOrigin()}/shops/${shop.slug}`;
  const maps = safeUrl(shop.mapsUrl);
  const since = shop.since
    ? new Date(shop.since).toLocaleDateString("en-GB", { month: "long", year: "numeric" })
    : null;
  const hours = shopHours(shop.opensAt, shop.closesAt, shop.weeklyOff);
  const place = [shop.area, shop.city].filter(Boolean).join(", ");

  return (
    <div className="mx-auto max-w-[60rem] px-5 py-8">
      {!hasSupabase && (
        <p role="note" className="mb-5 rounded-xl border border-dashed border-brand bg-soft px-4 py-3 font-semibold">
          {t.browse.demo}
        </p>
      )}

      <Link href="/phones" className="mb-4 inline-flex min-h-12 items-center font-semibold text-link underline">
        &larr; {t.listing.back}
      </Link>

      <section className="rounded-2xl border border-line bg-surface p-5">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge tone="brand">&#10003; {t.shopPage.verified}</Badge>
          {since && <span className="text-sm text-muted">{fmt(t.shopPage.since, { date: since })}</span>}
        </div>
        <div className="flex items-center gap-3">
          {shop.logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shop.logoUrl} alt="" width={64} height={64} className="h-16 w-16 shrink-0 rounded-2xl border border-line bg-soft object-cover" />
          )}
          <div className="min-w-0">
            <h1 className="m-0 text-3xl font-extrabold leading-tight tracking-tight">{shop.name}</h1>
            <p className="m-0 mt-1 text-muted">{place}</p>
          </div>
        </div>
        {shop.about && <p className="m-0 mt-3 whitespace-pre-line">{shop.about}</p>}
        {hours && (
          <p className="m-0 mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <Badge tone={hours.openNow ? "brand" : "dark"}>{hours.openNow ? t.shopPage.openNow : t.shopPage.closedNow}</Badge>
            <span className="text-muted">
              {fmt(t.shopPage.hoursValue, { from: hours.from, to: hours.to })}
              {hours.off !== null ? `. ${fmt(t.shopPage.closedOn, { day: t.shop.days[hours.off] })}` : ""}
            </span>
          </p>
        )}
        {shop.address && (
          <p className="m-0 mt-1 text-sm text-muted">
            {t.shopPage.address}: <span className="text-ink">{shop.address}</span>
          </p>
        )}
        <p className="mb-4 mt-3 text-sm text-muted">{t.shopPage.verifiedNote}</p>
        <div className="grid gap-2 sm:flex sm:flex-wrap">
          <a className="btn" href={waLink(contact, fmt(t.shopPage.waMessage, { link: shopUrl }))} target="_blank" rel="noopener noreferrer">
            {t.shopPage.contactWhatsapp}
          </a>
          <a className="btn-ghost" href={telLink(shop.phone)}>{t.shopPage.call}</a>
          {maps && (
            <a className="btn-ghost" href={maps} target="_blank" rel="noopener noreferrer">{t.shopPage.directions}</a>
          )}
        </div>
      </section>

      <h2 className="mb-1 mt-8 text-2xl font-bold">{t.shopPage.phonesTitle}</h2>
      <p className="mb-4 mt-0 text-sm font-semibold text-muted" role="status">
        {available === 1 ? t.shopPage.phoneAvailableOne : fmt(t.shopPage.phonesAvailable, { n: available })}
      </p>
      {listings.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-6 text-center">
          <p className="m-0 font-bold">{t.shopPage.noPhones}</p>
          <Link href="/phones" className="btn mt-4">{t.shopPage.allPhones}</Link>
        </div>
      ) : (
        <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(240px,1fr))]">
          {listings.map((l) => (
            <ListingCard key={l.id} l={l} />
          ))}
        </div>
      )}
    </div>
  );
}
