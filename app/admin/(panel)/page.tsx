import Link from "next/link";
import { createSessionClient } from "@/lib/session";

async function count(table: string, filter?: (q: any) => any): Promise<number | null> {
  const supabase = await createSessionClient();
  let q = supabase.from(table).select("*", { count: "exact", head: true });
  if (filter) q = filter(q);
  const { count: n, error } = await q;
  return error ? null : (n ?? 0);
}

export default async function AdminHome() {
  const [pendingShops, approvedShops, liveListings, openReports] = await Promise.all([
    count("shops", (q) => q.eq("status", "pending")),
    count("shops", (q) => q.eq("status", "approved")),
    count("listings", (q) => q.in("status", ["active", "reserved"])),
    count("reports", (q) => q.eq("resolved", false)),
  ]);

  const cards: [string, number | null][] = [
    ["Shops waiting for approval", pendingShops],
    ["Approved shops", approvedShops],
    ["Live listings", liveListings],
    ["Open reports", openReports],
  ];

  return (
    <div>
      <h1 className="m-0 text-3xl font-extrabold tracking-tight">Dashboard</h1>
      <div className="mt-5 grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(200px,1fr))]">
        {cards.map(([label, n]) => (
          <div key={label} className="rounded-2xl border border-line bg-surface p-4">
            <p className="m-0 text-3xl font-extrabold">{n ?? "?"}</p>
            <p className="m-0 text-sm text-muted">{label}</p>
          </div>
        ))}
      </div>

      <h2 className="mb-2 mt-8 text-xl font-bold">Manage</h2>
      <p className="m-0">
        <Link href="/admin/shops" className="font-semibold text-link underline">
          Shops: approve and check documents
        </Link>
      </p>
      <p className="mt-3">
        <Link href="/admin/catalog" className="font-semibold text-link underline">
          Catalog: cities, brands and models
        </Link>
      </p>
      <p className="mt-3">
        <Link href="/admin/log" className="font-semibold text-link underline">
          Activity: what admins did
        </Link>
      </p>
      <p className="mt-3">
        <Link href="/admin/logins" className="font-semibold text-link underline">
          Logins: create or reset a shopkeeper login
        </Link>
      </p>
      <p className="mt-3">
        <Link href="/admin/listings" className="font-semibold text-link underline">
          Listings: find and remove phones
        </Link>
      </p>
      <p className="mt-3">
        <Link href="/admin/reports" className="font-semibold text-link underline">
          Reports: check what buyers flagged
        </Link>
      </p>
    </div>
  );
}
