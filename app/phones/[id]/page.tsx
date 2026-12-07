import type { Metadata } from "next";
import BackLink from "@/components/BackLink";
import Link from "next/link";
import { notFound } from "next/navigation";
import Badge from "@/components/Badge";
import ContactButtons from "@/components/ContactButtons";
import Gallery from "@/components/Gallery";
import SaveButton from "@/components/SaveButton";
import ShareButton from "@/components/ShareButton";
import { getOrigin } from "@/lib/origin";
import PhoneArt from "@/components/PhoneArt";
import ReportListing from "@/components/ReportListing";
import { UUID_RE, discount, formatPkr, ramText, safeUrl, telLink, waLink, soldInText } from "@/lib/format";
import { getListing, hasSupabase } from "@/lib/listings";
import { fmt, t } from "@/lib/strings";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const l = UUID_RE.test(id) ? await getListing(id) : null;
  if (!l) return { title: t.errors.notFoundTitle };
  const name = `${l.brand} ${l.model}`;
  const bits = [l.storageGb ? `${l.storageGb} GB` : null, `${l.condition}/10`, formatPkr(l.pricePkr)].filter(Boolean);
  return {
    title: name,
    description: `${name}, ${bits.join(", ")}. Sold by ${l.shop.name}, ${l.shop.area}.`,
    alternates: { canonical: `/phones/${id}` },
  };
}

export default async function ListingPage({ params }: { params: Params }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const l = await getListing(id);
  if (!l) notFound();

  const name = `${l.brand} ${l.model}`;
  const sold = l.status === "sold";
  const soldIn = soldInText(l, t.listing.soldIn);
  const contactNumber = l.shop.whatsapp ?? l.shop.phone;
  const phoneText = [name, l.storageGb ? `${l.storageGb}GB` : null].filter(Boolean).join(" ");
  const pageUrl = `${await getOrigin()}/phones/${l.id}`;
  // The WhatsApp message carries the link of THIS phone, so the shop sees exactly which one it is.
  const waHref = waLink(contactNumber, fmt(t.listing.waMessage, { phone: phoneText, price: formatPkr(l.pricePkr), link: pageUrl }));
  const mapHref = safeUrl(l.shop.mapsUrl);

  const off = discount(l.pricePkr, l.comparePricePkr);

  const rows: [string, string][] = [
    [t.listing.storage, l.storageGb ? fmt(t.filters.storageOption, { n: l.storageGb }) : ""],
    [t.listing.ramLabel, l.ramGb ? (l.ramExtraGb ? fmt(t.listing.ramExtended, { a: l.ramGb, b: l.ramExtraGb }) : ramText(l.ramGb, null)) : ""],
    [t.listing.colour, l.color ?? ""],
    [t.listing.condition, fmt(t.listing.conditionValue, { n: l.condition })],
    [t.listing.battery, l.batteryHealth ? fmt(t.listing.batteryValue, { n: l.batteryHealth }) : ""],
    [t.listing.pta, t.pta[l.pta]],
    [t.details.lock, l.networkLock ? t.details.locks[l.networkLock] : ""],
    [t.details.origin, l.modelOrigin ? t.details.origins[l.modelOrigin] : ""],
    [t.listing.accessories, l.accessories ?? ""],
    [t.listing.warranty, l.warrantyNote ?? ""],
  ];

  // Structured data: lets Google show the price, photo and availability next to the result.
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    image: l.images.slice(0, 5),
    description: l.description || `${name}, used phone sold by ${l.shop.name}, ${l.shop.area}.`,
    brand: { "@type": "Brand", name: l.brand },
    itemCondition: "https://schema.org/UsedCondition",
    offers: {
      "@type": "Offer",
      url: pageUrl,
      priceCurrency: "PKR",
      price: l.pricePkr,
      availability: l.status === "sold" ? "https://schema.org/SoldOut" : l.status === "reserved" ? "https://schema.org/LimitedAvailability" : "https://schema.org/InStock",
      seller: { "@type": "LocalBusiness", name: l.shop.name, address: { "@type": "PostalAddress", addressLocality: l.shop.area, addressCountry: "PK" } },
    },
  }).replace(/</g, "\\u003c");

  return (
    <div className="mx-auto max-w-[60rem] px-5 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      {!hasSupabase && (
        <p role="note" className="mb-5 rounded-xl border border-dashed border-brand bg-soft px-4 py-3 font-semibold">
          {t.browse.demo}
        </p>
      )}

      <BackLink href="/phones" label={t.listing.back} />

      <div className="grid gap-8 md:grid-cols-2">
        <div>
          {l.images.length > 0 || l.videoId ? (
            <Gallery images={l.images} name={name} videoId={l.videoId} />
          ) : (
            <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-line">
              <PhoneArt label={t.listing.noPhoto} />
            </div>
          )}
        </div>

        <div>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {l.status !== "active" && <Badge tone="dark">{t.status[l.status]}</Badge>}
            <Badge tone="brand">{fmt(t.listing.conditionValue, { n: l.condition })}</Badge>
            <Badge>{t.pta[l.pta]}</Badge>
            {l.networkLock && <Badge>{t.details.locks[l.networkLock]}</Badge>}
          </div>
          <div className="flex items-start justify-between gap-3">
            <h1 className="m-0 min-w-0 break-words text-3xl font-extrabold leading-tight tracking-tight">{name}</h1>
            <div className="flex shrink-0 gap-2">
              <SaveButton id={l.id} name={name} price={l.pricePkr} variant="bordered" />
              <ShareButton
              url={pageUrl}
              title={name}
              text={fmt(t.listing.shareText, { phone: phoneText, price: formatPkr(l.pricePkr) })}
              label={t.listing.share}
              copiedLabel={t.listing.shareCopied}
            />
            </div>
          </div>
          <p className="mb-1 mt-2 flex flex-wrap items-baseline gap-x-3 text-3xl font-extrabold">
            {formatPkr(l.pricePkr)}
            {off && <s className="text-lg font-normal text-muted">{formatPkr(l.comparePricePkr as number)}</s>}
          </p>
          {off ? (
            <p className="mb-4 mt-1 flex flex-wrap items-center gap-2">
              <Badge tone="dark">{fmt(t.listing.discountOff, { n: off.percent })}</Badge>
              <span className="text-sm font-semibold">{fmt(t.listing.youSave, { amount: formatPkr(off.saves) })}</span>
            </p>
          ) : (
            <div className="mb-3" />
          )}

          <p className="mb-4 text-sm text-muted">
            {t.listing.soldShop}{" "}
            <Link href={`/shops/${l.shop.slug}`} className="font-bold text-link underline">{l.shop.name}</Link>
            {/* phones: a small tick right after the name; bigger screens: the full "Verified shop" label */}
            <span role="img" aria-label={t.shopPage.verified} title={t.shopPage.verified} className="ml-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-brand align-text-bottom text-xs font-extrabold text-ink sm:hidden">&#10003;</span>
            , {l.shop.area}{" "}
            <span className="hidden sm:inline"><Badge tone="brand">&#10003; {t.shopPage.verified}</Badge></span>
          </p>

          {sold ? (
            <p role="status" className="rounded-xl border border-line bg-surface p-4 font-semibold">{t.listing.soldNote}{soldIn ? ` ${soldIn}.` : ""}</p>
          ) : (
            <>
              {l.status === "reserved" && (
                <p role="status" className="mb-3 rounded-xl border border-line bg-surface p-4">{t.listing.reservedNote}</p>
              )}
              <ContactButtons
                listingId={l.id}
                waHref={waHref}
                telHref={telLink(l.shop.phone)}
                whatsappLabel={t.listing.whatsapp}
                callLabel={t.listing.call}
              />
            </>
          )}

          {mapHref && (
            <p className="mt-3">
              <a href={mapHref} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center font-semibold text-link underline">
                {t.listing.directions}
              </a>
            </p>
          )}
        </div>
      </div>

      <section className="mt-10 grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="mb-3 text-xl font-bold">{t.listing.details}</h2>
          <dl className="m-0 divide-y divide-line rounded-2xl border border-line bg-surface">
            {rows
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-3">
                  <dt className="text-muted">{k}</dt>
                  <dd className="m-0 text-right font-semibold">{v}</dd>
                </div>
              ))}
          </dl>
          {l.checks.length > 0 && (
            <ul className="m-0 mt-4 flex list-none flex-wrap gap-2 p-0">
              {l.checks.map((c) => (
                <li key={c} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm font-semibold">
                  <span aria-hidden="true" className="text-brand">&#10003;</span>
                  {t.details.checks[c]}
                </li>
              ))}
            </ul>
          )}
          {l.description && (
            <>
              <h2 className="mb-2 mt-6 text-xl font-bold">{t.listing.about}</h2>
              <p className="m-0 whitespace-pre-line">{l.description}</p>
            </>
          )}
        </div>

        <div>
          <h2 className="mb-3 text-xl font-bold">{t.listing.checklistTitle}</h2>
          <ul className="m-0 list-disc space-y-2 pl-5">
            {t.listing.checklist.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <p className="mt-6 rounded-xl border border-line bg-surface p-4 text-sm text-muted">{t.footer.disclaimer}</p>
          <p className="m-0 mt-2"><ReportListing id={l.id} /></p>
        </div>
      </section>
    </div>
  );
}
