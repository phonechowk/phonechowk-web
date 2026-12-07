import Link from "next/link";
import SubmitButton from "@/components/SubmitButton";
import { formatPkr, REQUEST_DAYS, waLink } from "@/lib/format";
import { freshRule } from "@/lib/listings";
import { fits, prettyMobile, wantText, type Candidate, type PhoneRequest } from "@/lib/requests";
import { createSessionClient } from "@/lib/session";
import { fmt, t } from "@/lib/strings";
import { closeRequest, deleteRequest, markSent, purgeExpired } from "./actions";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type One<T> = T | T[] | null;
const one = <T,>(v: One<T>): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

type ReqRow = {
  id: string; created_at: string; brand_id: number | null; model: string; storage_gb: number | null;
  budget_min: number; budget_max: number; whatsapp: string;
  brands: One<{ name: string }>; cities: One<{ slug: string; name: string }>;
};
type ListRow = {
  id: string; model: string; price_pkr: number; storage_gb: number | null; brand_id: number;
  brands: One<{ name: string }>; shops: One<{ name: string; area: string; cities: One<{ slug: string }> }>;
};

const DAY = 86400000;

export default async function AdminRequests({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const supabase = await createSessionClient();
  const cutoff = new Date(Date.now() - REQUEST_DAYS * DAY).toISOString();

  const [reqRes, listRes, sentRes, oldRes] = await Promise.all([
    supabase
      .from("phone_requests")
      .select("id,created_at,brand_id,model,storage_gb,budget_min,budget_max,whatsapp,brands(name),cities(slug,name)")
      .eq("status", "open")
      .gte("created_at", cutoff)
      .order("created_at", { ascending: false })
      .limit(300),
    supabase
      .from("listings")
      .select("id,model,price_pkr,storage_gb,brand_id,brands(name),shops(name,area,cities(slug))")
      .eq("status", "active")
      .or(freshRule())
      .limit(1000),
    supabase.from("request_notified").select("request_id,listing_id").limit(5000),
    supabase.from("phone_requests").select("id", { count: "exact", head: true }).lt("created_at", cutoff),
  ]);

  const failed = Boolean(reqRes.error || listRes.error || sentRes.error);
  const requests: PhoneRequest[] = ((reqRes.data ?? []) as unknown as ReqRow[]).map((r) => ({
    id: r.id, createdAt: r.created_at, brandId: r.brand_id, brandName: one(r.brands)?.name ?? null, model: r.model,
    storageGb: r.storage_gb, budgetMin: r.budget_min, budgetMax: r.budget_max, whatsapp: r.whatsapp,
    citySlug: one(r.cities)?.slug ?? null, cityName: one(r.cities)?.name ?? null,
  }));
  const listings: (Candidate & { shopName: string })[] = ((listRes.data ?? []) as unknown as ListRow[]).map((l) => {
    const shop = one(l.shops);
    return {
      id: l.id, brandId: l.brand_id, brand: one(l.brands)?.name ?? "", model: l.model, storageGb: l.storage_gb, pricePkr: l.price_pkr,
      shopName: shop?.name ?? "", shopArea: shop?.area ?? "", citySlug: one(shop?.cities ?? null)?.slug ?? null,
    };
  });
  const sent = new Set((sentRes.data ?? []).map((r: { request_id: string; listing_id: string }) => `${r.request_id}:${r.listing_id}`));

  const pairs = requests.flatMap((r) => listings.filter((l) => fits(r, l)).map((l) => ({ r, l })));
  const toSend = pairs.filter(({ r, l }) => !sent.has(`${r.id}:${l.id}`));
  const matchCount = new Map<string, number>();
  pairs.forEach(({ r }) => matchCount.set(r.id, (matchCount.get(r.id) ?? 0) + 1));

  const okMsg: Record<string, string> = { sent: "Marked as messaged.", closed: "Request closed.", deleted: "Request deleted.", purged: "Expired requests deleted." };
  const msg = typeof sp.ok === "string" ? okMsg[sp.ok] : null;
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "";
  const age = (iso: string) => Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / DAY));

  return (
    <div>
      <h1 className="m-0 text-3xl font-extrabold tracking-tight">Phone requests</h1>
      <p className="mb-4 mt-2 max-w-xl text-muted">
        Customers who could not find a phone. When a live phone fits (brand, model, price and an area within 40 km), it shows under &ldquo;To message&rdquo;. Tap the WhatsApp button, send the message, then tap &ldquo;Mark as messaged&rdquo;. Requests stay for {REQUEST_DAYS} days.
      </p>
      {msg && <p role="status" className="mb-4 rounded-xl border border-line bg-surface p-4 font-semibold">{msg}</p>}
      {(failed || sp.err) && <p role="alert" className="mb-4 rounded-xl border border-line bg-surface p-4">Something went wrong. Did you run sql/015_phone_requests.sql in Supabase?</p>}

      <h2 className="mb-2 mt-6 text-xl font-bold">To message ({toSend.length})</h2>
      {toSend.length === 0 && <p className="m-0 text-muted">Nothing waiting. New matches appear here when shops list phones.</p>}
      <ul className="m-0 grid list-none gap-3 p-0">
        {toSend.map(({ r, l }) => {
          const text = fmt(t.request.waMessage, {
            want: wantText(r), budget: formatPkr(r.budgetMax), phone: `${l.brand} ${l.model}`, price: formatPkr(l.pricePkr),
            shop: l.shopName, area: l.shopArea, link: `${origin}/phones/${l.id}`,
          });
          return (
            <li key={`${r.id}:${l.id}`} className="rounded-2xl border border-line bg-surface p-4">
              <p className="m-0 text-sm text-muted">Asked for</p>
              <p className="m-0 font-bold">{wantText(r)} <span className="font-normal text-muted">up to {formatPkr(r.budgetMax)}{r.cityName ? `, ${r.cityName}` : ", any area"}</span></p>
              <p className="m-0 mt-1 text-sm text-muted">{prettyMobile(r.whatsapp)} &middot; {age(r.createdAt)} days ago</p>
              <p className="mb-0 mt-3 text-sm text-muted">Matching phone</p>
              <p className="m-0 font-bold">
                <Link href={`/phones/${l.id}`} className="text-ink">{l.brand} {l.model}{l.storageGb ? `, ${l.storageGb} GB` : ""}</Link>{" "}
                <span className="font-normal">{formatPkr(l.pricePkr)}</span>
              </p>
              <p className="m-0 text-sm text-muted">{l.shopName}, {l.shopArea}</p>
              <div className="mt-3 grid gap-2 sm:flex">
                <a className="btn" href={waLink(r.whatsapp, text)} target="_blank" rel="noopener noreferrer">Message on WhatsApp</a>
                <form action={markSent}>
                  <input type="hidden" name="request" value={r.id} />
                  <input type="hidden" name="listing" value={l.id} />
                  <SubmitButton className="btn-ghost w-full" pendingText="Saving...">Mark as messaged</SubmitButton>
                </form>
              </div>
            </li>
          );
        })}
      </ul>

      <h2 className="mb-2 mt-8 text-xl font-bold">Open requests ({requests.length})</h2>
      {requests.length === 0 && !failed && <p className="m-0 text-muted">No open requests yet.</p>}
      <ul className="m-0 grid list-none gap-3 p-0">
        {requests.map((r) => (
          <li key={r.id} className="rounded-2xl border border-line bg-surface p-4">
            <p className="m-0 font-bold">{wantText(r)}</p>
            <p className="m-0 text-sm text-muted">
              {formatPkr(r.budgetMin)} to {formatPkr(r.budgetMax)} &middot; {r.cityName ?? "any area"} &middot; {prettyMobile(r.whatsapp)}
            </p>
            <p className="m-0 text-sm text-muted">
              {age(r.createdAt)} days ago &middot; {Math.max(0, REQUEST_DAYS - age(r.createdAt))} days left &middot; {matchCount.get(r.id) ?? 0} matching phone(s)
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <form action={closeRequest}>
                <input type="hidden" name="id" value={r.id} />
                <SubmitButton className="btn-ghost" pendingText="Closing..." confirm="Close this request? It will leave the open list.">Close</SubmitButton>
              </form>
              <form action={deleteRequest}>
                <input type="hidden" name="id" value={r.id} />
                <SubmitButton className="btn-danger" pendingText="Deleting..." confirm="Delete this request for good?">Delete</SubmitButton>
              </form>
            </div>
          </li>
        ))}
      </ul>

      {(oldRes.count ?? 0) > 0 && (
        <form action={purgeExpired} className="mt-8">
          <SubmitButton className="btn-danger" pendingText="Deleting..." confirm="Delete all expired requests for good?">{`Delete ${oldRes.count} expired request(s)`}</SubmitButton>
        </form>
      )}
    </div>
  );
}
