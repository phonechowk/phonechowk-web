import Link from "next/link";
import { createSessionClient } from "@/lib/session";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const TABS = [
  ["", "Everything"],
  ["shop", "Shops"],
  ["listing", "Phones"],
  ["report", "Reports"],
  ["login", "Logins"],
  ["request", "Requests"],
] as const;

const WORDS: Record<string, string> = {
  shop_approved: "Approved shop",
  shop_rejected: "Rejected shop",
  shop_suspended: "Suspended shop",
  shop_pending: "Moved shop back to pending",
  shop_edited: "Edited shop details",
  listing_removed: "Removed phone",
  listing_restored: "Restored phone",
  report_closed: "Closed a report",
  report_reopened: "Opened a report again",
  request_notified: "Marked a phone request as messaged",
  request_closed: "Closed a phone request",
  request_deleted: "Deleted a phone request",
  requests_purged: "Deleted expired phone requests",
  login_created: "Created a shop login",
  password_reset: "Reset a shop password",
  logged_out: "Logged a shopkeeper out of all devices",
};

type Row = {
  id: number; created_at: string; admin_email: string | null; action: string;
  target_type: string; target_id: string | null; target_label: string | null; detail: string | null;
};

export default async function AdminLog({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const type = TABS.find((x) => x[0] === sp.type)?.[0] ?? "";
  const supabase = await createSessionClient();
  let q = supabase
    .from("admin_log")
    .select("id,created_at,admin_email,action,target_type,target_id,target_label,detail")
    .order("created_at", { ascending: false })
    .limit(200);
  if (type) q = q.eq("target_type", type);
  const { data, error } = await q;
  const rows = (data ?? []) as Row[];
  const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" });
  const link = (r: Row) =>
    r.target_type === "shop" && r.target_id ? `/admin/shops/${r.target_id}` : r.target_type === "listing" && r.target_id ? `/phones/${r.target_id}` : r.target_type === "report" ? "/admin/reports" : null;

  return (
    <div>
      <h1 className="m-0 text-3xl font-extrabold tracking-tight">Activity log</h1>
      <p className="mb-4 mt-2 max-w-xl text-muted">What admins did, newest first. Times are Pakistan time. Rows cannot be changed or deleted from the site.</p>
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {TABS.map(([v, label]) => (
          <Link key={v} href={v ? `/admin/log?type=${v}` : "/admin/log"} aria-current={v === type ? "page" : undefined}
            className={`shrink-0 rounded-full border-2 px-4 py-3 text-sm font-semibold no-underline ${v === type ? "border-brand bg-soft" : "border-line"}`}>
            {label}
          </Link>
        ))}
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl border border-line bg-surface p-4">Could not load the log. Run sql/012_admin_log.sql in Supabase first.</p>}
      {!error && rows.length === 0 && <p className="mt-4 text-muted">Nothing here yet.</p>}
      <ul className="m-0 mt-4 grid list-none gap-3 p-0">
        {rows.map((r) => {
          const href = link(r);
          return (
            <li key={r.id} className="min-w-0 rounded-2xl border border-line bg-surface p-4">
              <p className="m-0 font-bold">{WORDS[r.action] ?? r.action}</p>
              <p className="m-0 break-words">
                {r.target_label ? (href ? <Link href={href} className="font-semibold text-link underline">{r.target_label}</Link> : r.target_label) : null}
              </p>
              {r.detail && <p className="m-0 mt-1 break-words text-sm">{r.detail}</p>}
              <p className="m-0 mt-1 text-xs text-muted">{when(r.created_at)} · {r.admin_email ?? "unknown admin"}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
