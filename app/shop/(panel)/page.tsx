import Link from "next/link";
import Badge from "@/components/Badge";
import FormNotice from "@/components/FormNotice";
import SubmitButton from "@/components/SubmitButton";
import { formatPkr } from "@/lib/format";
import { getShopContext } from "@/lib/shopSession";
import { listingImageUrl } from "@/lib/supabase";
import { fmt, t } from "@/lib/strings";
import { deleteListing, setListingStatus } from "../actions";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

type Row = {
  id: string;
  model: string;
  storage_gb: number | null;
  price_pkr: number;
  status: "draft" | "active" | "reserved" | "sold" | "removed";
  brands: { name: string } | null;
  listing_images: { path: string; position: number }[];
};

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

  let listings: Row[] = [];
  if (shop.status === "approved") {
    const { data } = await supabase
      .from("listings")
      .select("id,model,storage_gb,price_pkr,status,brands(name),listing_images(path,position)")
      .eq("shop_id", shop.id)
      .neq("status", "removed")
      .order("created_at", { ascending: false });
    listings = (data ?? []) as unknown as Row[];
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
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="m-0 text-xl font-bold">{s.myPhones}</h2>
            <Link href="/shop/phones/new" className="btn">{s.addPhone}</Link>
          </div>
          {listings.length === 0 ? (
            <p className="text-muted">{s.noPhones}</p>
          ) : (
            <>
            <p className="m-0 mb-3 text-sm text-muted">{s.statusHelp}</p>
            <ul className="m-0 grid list-none gap-3 p-0">
              {listings.map((l) => {
                const first = [...l.listing_images].sort((a, b) => a.position - b.position)[0];
                const name = `${l.brands?.name ?? ""} ${l.model}`.trim();
                const status = (to: string, label: string, ghost = true) => (
                  <form action={setListingStatus}>
                    <input type="hidden" name="id" value={l.id} />
                    <input type="hidden" name="status" value={to} />
                    <SubmitButton pendingText={s.saving} className={`${ghost ? "btn-ghost" : "btn"} !px-4 !text-sm`}>{label}</SubmitButton>
                  </form>
                );
                return (
                  <li key={l.id} className="flex gap-3 rounded-2xl border border-line bg-surface p-3">
                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-soft">
                      {first && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={listingImageUrl(first.path)} alt="" loading="lazy" className="h-full w-full object-cover" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="m-0 truncate font-bold">{name}</p>
                      <p className="m-0 text-sm text-muted">
                        {l.storage_gb ? fmt(t.filters.storageOption, { n: l.storage_gb }) + " · " : ""}
                        {formatPkr(l.price_pkr)}
                      </p>
                      <div className="mt-1">
                        <Badge tone={l.status === "active" ? "brand" : "dark"}>
                          {l.status === "draft" ? s.statusDraft : t.status[l.status as "active" | "reserved" | "sold"]}
                        </Badge>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Link href={`/shop/phones/${l.id}`} className="btn-ghost !px-4 !text-sm">{s.editPhone}</Link>
                        {l.status !== "active" && status("active", l.status === "draft" ? s.publishNow : s.markAvailable, false)}
                        {l.status !== "reserved" && l.status !== "draft" && status("reserved", s.markReserved)}
                        {l.status !== "sold" && l.status !== "draft" && status("sold", s.markSold)}
                        {l.status !== "draft" && status("draft", s.hide)}
                        <form action={deleteListing}>
                          <input type="hidden" name="id" value={l.id} />
                          <SubmitButton pendingText={s.saving} confirm={s.deleteConfirm} className="btn-ghost !px-4 !text-sm">{s.delete}</SubmitButton>
                        </form>
                      </div>
                    </div>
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
