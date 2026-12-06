import SearchButton from "@/components/SearchButton";
import Link from "next/link";
import Badge from "@/components/Badge";
import FormNotice from "@/components/FormNotice";
import DeletePhone from "@/components/DeletePhone";
import SubmitButton from "@/components/SubmitButton";
import { EXPIRY_DAYS, discount, formatPkr, ramText } from "@/lib/format";
import { cleanQuery, matchesAll } from "@/lib/search";
import { getShopContext } from "@/lib/shopSession";
import { listingImageUrl } from "@/lib/supabase";
import { fmt, t } from "@/lib/strings";
import { confirmListing, deleteListing, setListingStatus } from "../actions";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

type Row = {
  id: string;
  model: string;
  storage_gb: number | null;
  price_pkr: number;
  compare_price_pkr: number | null;
  ram_gb: number | null;
  ram_extra_gb: number | null;
  last_confirmed_at: string;
  status: "draft" | "active" | "reserved" | "sold" | "removed";
  brands: { name: string } | null;
  listing_images: { path: string; position: number }[];
};

type RemovedRow = { id: string; model: string; removed_reason: string | null; brands: { name: string } | null };

export default async function ShopHome({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const { supabase, shop } = await getShopContext();
  const s = t.shop;
  const ok = typeof sp.ok === "string" ? ((s.ok as Record<string, string>)[sp.ok] ?? s.saved) : null;

  if (!shop) {
    return (
      <div>
        <h1 className="m-0 text-3xl font-extrabold tracking-tight">{s.noShopTitle}</h1>
        <p className="mb-5 mt-2 text-muted">{s.noShopBody}</p>
        <Link href="/shop/setup" className="btn">{s.setupCta}</Link>
      </div>
    );
  }

  const notice = (title: string, body: string, extra?: string) => (
    <div role="status" className="mb-6 rounded-2xl border border-line bg-surface p-4">
      <h2 className="m-0 text-lg font-bold">{title}</h2>
      <p className="m-0 mt-1 text-muted">{body}</p>
      {extra && <p className="m-0 mt-1 font-semibold">{extra}</p>}
    </div>
  );

  const { data: kyc } = await supabase
    .from("shop_kyc")
    .select("cnic_front_path,cnic_back_path,shop_photo_path")
    .eq("shop_id", shop.id)
    .maybeSingle();
  const docsDone = Boolean(kyc?.cnic_front_path && kyc?.cnic_back_path && kyc?.shop_photo_path);

  const q = cleanQuery(sp.q);
  const STATUS_TABS = ["active", "reserved", "sold", "draft"] as const;
  const statusFilter = STATUS_TABS.find((x) => x === sp.status);
  let listings: Row[] = [];
  let totalCount = 0;
  const stats: Record<string, { view: number; whatsapp_click: number; call_click: number }> = {};
  const totals = { view: 0, whatsapp_click: 0, call_click: 0 };
  let removed: RemovedRow[] = [];
  if (shop.status === "approved") {
    const { data } = await supabase
      .from("listings")
      .select("id,model,storage_gb,ram_gb,ram_extra_gb,price_pkr,compare_price_pkr,last_confirmed_at,status,brands(name),listing_images(path,position)")
      .eq("shop_id", shop.id)
      .neq("status", "removed")
      .order("created_at", { ascending: false });
    const all = (data ?? []) as unknown as Row[];
    totalCount = all.length;
    // Buyer actions of the last 7 days (views, WhatsApp taps, calls) for this shop.
    const since = new Date(Date.now() - 7 * 86400000).toISOString();
    const { data: ev } = await supabase
      .from("listing_events")
      .select("listing_id,type")
      .eq("shop_id", shop.id)
      .gte("created_at", since)
      .limit(5000);
    for (const e of (ev ?? []) as { listing_id: string; type: string }[]) {
      const c = (stats[e.listing_id] ??= { view: 0, whatsapp_click: 0, call_click: 0 });
      if (e.type in c) c[e.type as keyof typeof c]++;
      if (e.type in totals) totals[e.type as keyof typeof totals]++;
    }
    // Phones an admin removed (the shop can still read its own rows).
    const { data: rem } = await supabase
      .from("listings")
      .select("id,model,removed_reason,brands(name)")
      .eq("shop_id", shop.id)
      .eq("status", "removed");
    removed = (rem ?? []) as unknown as RemovedRow[];
    // Search and status filter run here (a shop has few phones, so this is quick).
    listings = all.filter(
      (l) => (!statusFilter || l.status === statusFilter) && (!q || matchesAll(`${l.brands?.name ?? ""} ${l.model}`, q)),
    );
  }

  return (
    <div>
      <h1 className="m-0 text-3xl font-extrabold tracking-tight">{fmt(s.welcome, { name: shop.name })}</h1>
      <div className="mt-4"><FormNotice sp={sp} /></div>
      {ok && <p role="status" className="mb-4 mt-4 rounded-xl border border-line bg-surface p-4 font-semibold">{ok}</p>}

      <div className="mt-4" />
      {shop.status === "pending" && !docsDone && (
        <div role="status" className="mb-6 rounded-2xl border border-brand bg-soft p-4">
          <h2 className="m-0 text-lg font-bold">{s.docsMissingTitle}</h2>
          <p className="m-0 mt-1">{s.docsMissingBody}</p>
          <Link href="/shop/setup" className="btn mt-3">{s.docsMissingCta}</Link>
        </div>
      )}
      {shop.status === "pending" && docsDone && notice(s.pendingTitle, s.pendingBody)}
      {shop.status === "rejected" &&
        notice(s.rejectedTitle, s.rejectedBody, shop.rejection_reason ? fmt(s.rejectedReason, { reason: shop.rejection_reason }) : undefined)}
      {shop.status === "suspended" && notice(s.suspendedTitle, s.suspendedBody)}

      {shop.status === "approved" && (
        <>
          {removed.length > 0 && (
            <div role="status" className="mb-6 rounded-2xl border border-line bg-surface p-4">
              <h2 className="m-0 text-lg font-bold">{s.removedTitle}</h2>
              <p className="m-0 mt-1 text-sm text-muted">{s.removedBody}</p>
              <ul className="m-0 mt-2 list-disc pl-5 text-sm">
                {removed.map((r) => (
                  <li key={r.id}>
                    <strong>{`${r.brands?.name ?? ""} ${r.model}`.trim()}</strong>
                    {r.removed_reason ? `. ${fmt(s.removedReason, { reason: r.removed_reason })}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mb-6 rounded-2xl border border-line bg-surface p-4">
            <h2 className="m-0 text-lg font-bold">{s.statsTitle}</h2>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center">
              {([[totals.view, s.statsViews], [totals.whatsapp_click, s.statsWhatsapp], [totals.call_click, s.statsCalls]] as [number, string][]).map(([n, label]) => (
                <div key={label}>
                  <p className="m-0 text-3xl font-extrabold">{n}</p>
                  <p className="m-0 text-xs text-muted">{label}</p>
                </div>
              ))}
            </div>
            <p className="m-0 mt-2 text-xs text-muted">{s.statsHint}</p>
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="m-0 text-xl font-bold">{s.myPhones}</h2>
            <Link href="/shop/phones/new" className="btn">{s.addPhone}</Link>
          </div>
          {totalCount > 0 && (
            <div className="mb-4">
              <form action="/shop" method="get" role="search" className="flex gap-2">
                {statusFilter && <input type="hidden" name="status" value={statusFilter} />}
                <label htmlFor="shop-search" className="sr-only">{s.searchPhones}</label>
                <input id="shop-search" type="search" name="q" defaultValue={q ?? ""} maxLength={40} placeholder={s.searchPhonesHint} className="field min-w-0 flex-1" />
                <SearchButton label={s.searchButton} />
              </form>
              <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
                {([undefined, ...STATUS_TABS] as const).map((x) => {
                  const params = new URLSearchParams();
                  if (q) params.set("q", q);
                  if (x) params.set("status", x);
                  const label = !x ? s.filterAll : x === "draft" ? s.statusDraft : t.status[x];
                  return (
                    <Link
                      key={x ?? "all"}
                      href={params.toString() ? `/shop?${params}` : "/shop"}
                      aria-current={x === statusFilter ? "page" : undefined}
                      className={`inline-flex min-h-12 shrink-0 items-center rounded-full border-2 px-4 text-sm font-semibold no-underline ${x === statusFilter ? "border-brand bg-soft" : "border-line"}`}
                    >
                      {label}
                    </Link>
                  );
                })}
              </div>
              <p role="status" className="m-0 mt-2 text-sm text-muted">{fmt(s.filterShown, { n: listings.length })}</p>
            </div>
          )}
          {totalCount === 0 ? (
            <p className="text-muted">{s.noPhones}</p>
          ) : listings.length === 0 ? (
            <p className="text-muted">{s.noMatch}</p>
          ) : (
            <>
            <p className="m-0 mb-3 text-sm text-muted">{s.statusHelp}</p>
            <ul className="m-0 grid min-w-0 list-none gap-3 p-0">
              {listings.map((l) => {
                const first = [...l.listing_images].sort((a, b) => a.position - b.position)[0];
                const name = `${l.brands?.name ?? ""} ${l.model}`.trim();
                const status = (to: string, label: string, ghost = true) => (
                  <form action={setListingStatus}>
                    <input type="hidden" name="id" value={l.id} />
                    <input type="hidden" name="status" value={to} />
                    <SubmitButton pendingText={s.saving} className={`${ghost ? "btn-ghost" : "btn"} w-full !px-3 !text-sm`}>{label}</SubmitButton>
                  </form>
                );
                const off = discount(l.price_pkr, l.compare_price_pkr);
                const specs = [
                  l.ram_gb ? ramText(l.ram_gb, l.ram_extra_gb) + " RAM" : "",
                  l.storage_gb ? fmt(t.filters.storageOption, { n: l.storage_gb }) : "",
                ].filter(Boolean).join(" · ");
                // One main button per phone (what a shop does next). Everything else is under "More".
                const live = l.status === "active" || l.status === "reserved";
                const daysLeft = EXPIRY_DAYS - Math.floor((Date.now() - new Date(l.last_confirmed_at).getTime()) / 86400000);
                const expired = live && daysLeft <= 0;
                const needsConfirm = live && daysLeft <= 5;
                const stillAvailable = (
                  <form action={confirmListing}>
                    <input type="hidden" name="id" value={l.id} />
                    <SubmitButton pendingText={s.saving} className="btn w-full !px-3 !text-sm">{s.stillAvailable}</SubmitButton>
                  </form>
                );
                // One main button per phone (what a shop does next). Everything else is under "More".
                const main = needsConfirm ? stillAvailable
                  : l.status === "draft" ? status("active", s.publishNow, false)
                  : l.status === "active" ? status("sold", s.markSold, false)
                  : status("active", s.markAvailable, false);
                return (
                  <li key={l.id} className="min-w-0 rounded-2xl border border-line bg-surface p-3">
                    <div className="flex gap-3">
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-soft">
                        {first && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={listingImageUrl(first.path)} alt="" loading="lazy" className="h-full w-full object-cover" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="m-0 min-w-0 break-words font-bold [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] overflow-hidden">{name}</p>
                          <Badge tone={l.status === "active" && !expired ? "brand" : "dark"}>
                            {expired ? s.statusExpired : l.status === "draft" ? s.statusDraft : t.status[l.status as "active" | "reserved" | "sold"]}
                          </Badge>
                        </div>
                        {specs && <p className="m-0 text-sm text-muted">{specs}</p>}
                        <p className="m-0 mt-0.5 flex flex-wrap items-baseline gap-x-2 font-extrabold">
                          {formatPkr(l.price_pkr)}
                          {off && (
                            <>
                              <s className="text-sm font-normal text-muted">{formatPkr(l.compare_price_pkr as number)}</s>
                              <span className="text-xs font-bold text-link">{off.percent}% off</span>
                            </>
                          )}
                        </p>
                        {stats[l.id] && (
                          <p className="m-0 mt-0.5 text-xs text-muted">
                            {fmt(s.phoneStats, { views: stats[l.id].view, wa: stats[l.id].whatsapp_click, calls: stats[l.id].call_click })}
                          </p>
                        )}
                      </div>
                    </div>

                    {needsConfirm && (
                      <p className="m-0 mt-2 text-xs font-semibold">{expired ? s.expiredNote : fmt(s.expiresSoon, { n: daysLeft })}</p>
                    )}

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <Link href={`/shop/phones/${l.id}`} className="btn-ghost w-full !px-3 !text-sm">{s.editPhone}</Link>
                      {main}
                    </div>

                    <details className="group mt-2">
                      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-center gap-1 rounded-xl text-sm font-semibold text-muted hover:bg-soft [&::-webkit-details-marker]:hidden">
                        {s.moreActions} <span aria-hidden="true" className="text-xs transition-transform group-open:rotate-180">&#9662;</span>
                      </summary>
                      <div className="mt-1 grid gap-2 border-t border-line pt-3">
                        <Link href={`/shop/phones/new?from=${l.id}`} className="btn-ghost w-full !px-3 !text-sm">{s.duplicate}</Link>
                        {l.status === "active" && status("reserved", s.markReserved)}
                        {live && (l.status === "reserved" || needsConfirm) && status("sold", s.markSold)}
                        {l.status !== "draft" && status("draft", s.hide)}
                        <DeletePhone
                          id={l.id}
                          name={name}
                          hideAction={setListingStatus}
                          deleteAction={deleteListing}
                          fullWidth
                          labels={{
                            open: s.delete, title: s.deleteTitle, body: s.deleteBody, hide: s.hideInstead,
                            hideNote: s.hideNote, del: s.deleteForever, close: s.closeDialog, cancel: s.cancel, working: s.saving,
                          }}
                        />
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
            </>
          )}
        </>
      )}
    </div>
  );
}
