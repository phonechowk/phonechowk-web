import SearchButton from "@/components/SearchButton";
import Link from "next/link";
import { createSessionClient } from "@/lib/session";
import { cleanQuery, dbLike, words } from "@/lib/search";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const TABS = ["pending", "approved", "rejected", "suspended"] as const;

export default async function AdminShops({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const tab = TABS.find((x) => x === sp.status) ?? "pending";
  const q = cleanQuery(sp.q);
  const supabase = await createSessionClient();
  let query = supabase.from("shops").select("id,name,area,phone,status,created_at,cities(name)").order("created_at", { ascending: false });
  if (q) {
    // Searching looks in ALL statuses. Every word must match the shop name, area or phone number.
    for (const w of words(q)) query = query.or(`${dbLike("name", w)},${dbLike("area", w)},${dbLike("phone", w)}`);
  } else {
    query = query.eq("status", tab);
  }
  const { data, error } = await query.limit(100);
  const rows = (data ?? []) as unknown as { id: string; name: string; area: string; phone: string; status: string; created_at: string; cities: { name: string } | null }[];

  return (
    <div>
      <h1 className="m-0 text-3xl font-extrabold tracking-tight">Shops</h1>
      <form action="/admin/shops" method="get" role="search" className="mt-4 flex gap-2">
        <label htmlFor="shop-q" className="sr-only">Search shops</label>
        <input id="shop-q" type="search" name="q" defaultValue={q ?? ""} maxLength={40} placeholder="Search shop name, area or phone number" className="field min-w-0 flex-1" />
        <SearchButton />
      </form>
      {q && (
        <p className="m-0 mt-2 text-sm text-muted">
          Showing shops matching &ldquo;{q}&rdquo; in every status. <Link href="/admin/shops" className="font-semibold text-link underline">Clear search</Link>
        </p>
      )}
      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
        {TABS.map((x) => (
          <Link key={x} href={`/admin/shops?status=${x}`} aria-current={!q && x === tab ? "page" : undefined}
            className={`shrink-0 rounded-full border-2 px-4 py-3 text-sm font-semibold capitalize no-underline ${!q && x === tab ? "border-brand bg-soft" : "border-line"}`}>
            {x}
          </Link>
        ))}
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl border border-line bg-surface p-4">Could not load shops.</p>}
      {rows.length === 0 && !error && <p className="mt-4 text-muted">{q ? "No shops match." : `No ${tab} shops.`}</p>}
      <ul className="m-0 mt-4 grid list-none gap-3 p-0">
        {rows.map((r) => (
          <li key={r.id}>
            <Link href={`/admin/shops/${r.id}`} className="block rounded-2xl border border-line bg-surface p-4 no-underline hover:border-brand">
              <p className="m-0 font-bold text-ink">{r.name}</p>
              <p className="m-0 text-sm text-muted">{r.area}, {r.cities?.name} · {r.phone} · {q ? `${r.status} · ` : ""} {new Date(r.created_at).toLocaleDateString("en-GB")}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
