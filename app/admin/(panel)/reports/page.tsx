import Link from "next/link";
import RemoveListing from "@/components/RemoveListing";
import SubmitButton from "@/components/SubmitButton";
import { createSessionClient } from "@/lib/session";
import { removeListing, resolveReport } from "../listings/actions";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const REASONS: Record<string, string> = {
  scam: "Looks fake or a scam",
  wrong_info: "Wrong price or details",
  sold: "Phone is already sold",
  photos: "Photos are not of this phone",
  other: "Something else",
};
type Row = {
  id: string; reason: string; details: string | null; contact: string | null; resolved: boolean; created_at: string; listing_id: string;
  listings: { model: string; status: string; brands: { name: string } | null; shops: { name: string } | null } | null;
};

export default async function AdminReports({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const done = sp.status === "resolved";
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from("reports")
    .select("id,reason,details,contact,resolved,created_at,listing_id,listings(model,status,brands(name),shops(name))")
    .eq("resolved", done)
    .order("created_at", { ascending: false })
    .limit(100);
  const rows = (data ?? []) as unknown as Row[];
  const here = `/admin/reports${done ? "?status=resolved" : ""}`;
  const okMsg: Record<string, string> = { removed: "Phone removed and its reports closed.", resolved: "Report closed.", reopened: "Report opened again." };
  const msg = typeof sp.ok === "string" ? okMsg[sp.ok] : null;

  return (
    <div>
      <h1 className="m-0 text-3xl font-extrabold tracking-tight">Reports</h1>
      <div className="mt-4 flex gap-2">
        {[["Open", false], ["Closed", true]].map(([label, v]) => (
          <Link key={String(label)} href={v ? "/admin/reports?status=resolved" : "/admin/reports"} aria-current={v === done ? "page" : undefined}
            className={`rounded-full border-2 px-4 py-3 text-sm font-semibold no-underline ${v === done ? "border-brand bg-soft" : "border-line"}`}>
            {String(label)}
          </Link>
        ))}
      </div>
      {msg && <p role="status" className="mt-4 rounded-xl border border-line bg-surface p-4 font-semibold">{msg}</p>}
      {(error || sp.err) && <p role="alert" className="mt-4 rounded-xl border border-line bg-surface p-4">Something went wrong. Please try again.</p>}
      {rows.length === 0 && !error && <p className="mt-4 text-muted">{done ? "No closed reports." : "No open reports. Good news."}</p>}
      <ul className="m-0 mt-4 grid list-none gap-3 p-0">
        {rows.map((r) => {
          const name = `${r.listings?.brands?.name ?? ""} ${r.listings?.model ?? "Deleted phone"}`.trim();
          return (
            <li key={r.id} className="rounded-2xl border border-line bg-surface p-4">
              <p className="m-0 font-bold">{REASONS[r.reason] ?? r.reason}</p>
              <p className="m-0 text-sm text-muted">
                <Link href={`/phones/${r.listing_id}`} className="font-semibold text-link underline">{name}</Link> · {r.listings?.shops?.name} · {r.listings?.status} · {new Date(r.created_at).toLocaleDateString("en-GB")}
              </p>
              {r.details && <p className="m-0 mt-2 whitespace-pre-line">{r.details}</p>}
              {r.contact && <p className="m-0 mt-1 text-sm text-muted">Reporter: {r.contact}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <form action={resolveReport}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="back" value={here} />
                  <input type="hidden" name="resolved" value={done ? "0" : "1"} />
                  <SubmitButton pendingText="Saving..." className="btn-ghost">{done ? "Open again" : "Nothing wrong, close"}</SubmitButton>
                </form>
                {!done && r.listings && r.listings.status !== "removed" && (
                  <RemoveListing id={r.listing_id} name={name} back={here} action={removeListing} label="Remove phone" />
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
