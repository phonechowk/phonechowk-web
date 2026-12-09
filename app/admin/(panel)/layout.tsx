import type { Metadata } from "next";
import Link from "next/link";
import ClearNotice from "@/components/ClearNotice";
import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/session";
import { hasSupabase } from "@/lib/supabase";
import { signOut } from "../actions";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

// Every page inside (panel) is protected here: you must be logged in AND be listed in admin_users.
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  if (!hasSupabase) {
    return (
      <div className="mx-auto max-w-[60rem] px-5 py-10">
        <p className="rounded-xl border border-dashed border-brand bg-soft p-4 font-semibold">
          Admin needs Supabase. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then redeploy.
        </p>
      </div>
    );
  }

  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) {
    return (
      <div className="mx-auto max-w-[60rem] px-5 py-10">
        <h1 className="m-0 text-2xl font-extrabold">No access</h1>
        <p className="mb-4 mt-2 text-muted">This login is not an admin. Ask the owner to add it to the admin list.</p>
        <form action={signOut}>
          <button type="submit" className="btn-ghost !px-3">Log out</button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[60rem] px-5 py-6">
      <ClearNotice />
      <nav aria-label="Admin" className="no-scrollbar -mx-5 mb-6 flex items-center gap-1.5 overflow-x-auto border-b border-line px-5 pb-4 sm:mx-0 sm:px-0">
        <Link href="/admin" className="btn-ghost shrink-0 !px-3">Dashboard</Link>
        <Link href="/admin/shops" className="btn-ghost shrink-0 !px-3">Shops</Link>
        <Link href="/admin/listings" className="btn-ghost shrink-0 !px-3">Listings</Link>
        <Link href="/admin/reports" className="btn-ghost shrink-0 !px-3">Reports</Link>
        <Link href="/admin/requests" className="btn-ghost shrink-0 !px-3">Requests</Link>
        <Link href="/admin/logins" className="btn-ghost shrink-0 !px-3">Logins</Link>
        <Link href="/admin/log" className="btn-ghost shrink-0 !px-3">Activity</Link>
        <Link href="/admin/catalog" className="btn-ghost shrink-0 !px-3">Catalog</Link>
        <form action={signOut} className="ml-auto shrink-0">
          <button type="submit" className="btn-ghost !px-3">Log out</button>
        </form>
      </nav>
      {children}
    </div>
  );
}
