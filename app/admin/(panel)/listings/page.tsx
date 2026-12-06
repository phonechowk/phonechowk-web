import SearchButton from "@/components/SearchButton";
import Link from "next/link";
import RemoveListing from "@/components/RemoveListing";
import SubmitButton from "@/components/SubmitButton";
import { formatPkr } from "@/lib/format";
import { createSessionClient } from "@/lib/session";
import { cleanQuery, dbLike, words } from "@/lib/search";
import { removeListing, restoreListing } from "./actions";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const TABS = [
  ["live", "Live", ["active", "reserved"]],
  ["sold", "Sold", ["sold"]],
  ["draft", "Hidden", ["draft"]],
  ["removed", "Removed", ["removed"]],
] as const;

type Row = {
  id: string; model: string; price_pkr: number; status: string; removed_reason: string | null;
  brands: { name: string } | null; shops: { name: string; area: string } | null;
};

export default async function AdminListings({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const tab = TABS.find((x) => x[0] === sp.status) ?? TABS[0];
  const q = cleanQuery(sp.q);
  const supabase = await createSessionClient();
  let query = supabase
    .from("listings")
    .select("id,model,price_pkr,status,removed_reason,brands(name),shops(name,area)")
    .order("created_at", { ascending: false });
  if (q) {
    for (const w of words(q)) query = query.ilike("model", `%${w.replace(/[%_,()]/g, "")}%`);
  } else {
    query = query.in("status", [...tab[2]]);
  }
  const { data, error } = await query.limit(100);
  const rows = (data ?? []) as unknown as Row[];
  const here = `/admin/listings${q ? `?q=${encodeURIComponent(q)}` : `?status=${tab[0]}`}`;
  const msg = typeof sp.ok === "string" ? ({ removed: "Phone removed.", restored: "Phone restored as a hidden draft." } as Record<string, string>)[sp.ok] : null;

  return (
    <div>
      <h1 className="m-0 text-3xl font-extrabold tracking-tight">Listings</h1>
      <form action="/admin/listings" method="get" role="search" className="mt-4 flex gap-2">
        <label htmlFor="l-q" className="sr-only">Search phones</label>
        <input id="l-q" type="search" name="q" defaultValue={q ?? ""} maxLength={40} placeholder="Search by phone model" className="field min-w-0 flex-1" />
        <SearchButton />
      </form>
      {q && <p className="m-0 mt-2 text-sm text-muted">Showing phones matching &ldquo;{q}&rdquo; in every status. <Link href="/admin/listings" className="font-semibold text-link underline">Clear search</Link></p>}
      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
        {TABS.map((x) => (
          <Link key={x[0]} href={`/admin/listings?status=${x[0]}`} aria-current={!q && x[0] === tab[0] ? "page" : undefined}
            className={`shrink-0 rounded-full border-2 px-4 py-3 text-sm font-semibold no-underline ${!q && x[0] === tab[0] ? "border-brand bg-soft" : "border-line"}`}>
            {x[1]}
          </Link>
        ))}
      </div>
      {msg && <p role="status" className="mt-4 rounded-xl border border-line bg-surface p-4 font-semibold">{msg}</p>}
      {(error || sp.err) && <p role="alert" className="mt-4 rounded-xl border border-line bg-surface p-4">Something went wrong. Please try again.</p>}
      {rows.length === 0 && !error && <p className="mt-4 text-muted">No phones here.</p>}
      <ul className="m-0 mt-4 grid list-none gap-3 p-0">
        {rows.map((r) => {
          const name = `${r.brands?.name ?? ""} ${r.model}`.trim();
          return (
            <li key={r.id} className="rounded-2xl border border-line bg-surface p-4">
              <p className="m-0 font-bold">
                <Link href={`/phones/${r.id}`} className="text-ink">{name}</Link> <span className="font-normal text-muted">· {formatPkr(r.price_pkr)}</span>
              </p>
              <p className="m-0 text-sm text-muted">{r.shops?.name}, {r.shops?.area}{q ? ` · ${r.status}` : ""}</p>
              {r.status === "removed" && r.removed_reason && <p className="m-0 mt-1 text-sm">Reason: {r.removed_reason}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {r.status === "removed" ? (
                  <form action={restoreListing}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="back" value={here} />
                    <SubmitButton pendingText="Restoring..." className="btn-ghost">Restore as draft</SubmitButton>
                  </form>
                ) : (
                  <RemoveListing id={r.id} name={name} back={here} action={removeListing} />
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
