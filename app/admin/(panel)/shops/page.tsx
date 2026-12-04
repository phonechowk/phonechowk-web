import Link from "next/link";
import { createSessionClient } from "@/lib/session";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const TABS = ["pending", "approved", "rejected", "suspended"] as const;

export default async function AdminShops({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const tab = TABS.find((x) => x === sp.status) ?? "pending";
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from("shops")
    .select("id,name,area,phone,created_at,cities(name)")
    .eq("status", tab)
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as unknown as { id: string; name: string; area: string; phone: string; created_at: string; cities: { name: string } | null }[];

  return (
    <div>
      <h1 className="m-0 text-3xl font-extrabold tracking-tight">Shops</h1>
      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
        {TABS.map((x) => (
          <Link key={x} href={`/admin/shops?status=${x}`} aria-current={x === tab ? "page" : undefined}
            className={`shrink-0 rounded-full border-2 px-4 py-3 text-sm font-semibold capitalize no-underline ${x === tab ? "border-brand bg-soft" : "border-line"}`}>
            {x}
          </Link>
        ))}
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl border border-line bg-surface p-4">Could not load shops.</p>}
      {rows.length === 0 && !error && <p className="mt-4 text-muted">No {tab} shops.</p>}
      <ul className="m-0 mt-4 grid list-none gap-3 p-0">
        {rows.map((r) => (
          <li key={r.id}>
            <Link href={`/admin/shops/${r.id}`} className="block rounded-2xl border border-line bg-surface p-4 no-underline hover:border-brand">
              <p className="m-0 font-bold text-ink">{r.name}</p>
              <p className="m-0 text-sm text-muted">{r.area}, {r.cities?.name} · {r.phone} · {new Date(r.created_at).toLocaleDateString("en-GB")}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
