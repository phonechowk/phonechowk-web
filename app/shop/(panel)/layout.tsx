import type { Metadata } from "next";
import Link from "next/link";
import ClearNotice from "@/components/ClearNotice";
import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/session";
import { hasSupabase } from "@/lib/supabase";
import { t } from "@/lib/strings";
import { shopSignOut } from "../actions";

export const metadata: Metadata = { title: "My shop", robots: { index: false, follow: false } };

export default async function ShopPanelLayout({ children }: { children: React.ReactNode }) {
  if (!hasSupabase) redirect("/shop/login");
  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/shop/login");
  // Admin logins are not shop logins. (The demo shop belongs to the admin; use a separate test shop login.)
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin === true) redirect("/admin");

  return (
    <div className="mx-auto max-w-[60rem] px-5 py-6">
      <ClearNotice />
      <nav aria-label="Shop" className="no-scrollbar -mx-5 mb-6 flex items-center gap-2 overflow-x-auto border-b border-line px-5 pb-4 sm:mx-0 sm:px-0">
        <Link href="/shop" className="btn-ghost shrink-0">{t.shop.navDashboard}</Link>
        <Link href="/shop/phones/new" className="btn-ghost shrink-0">{t.shop.navAdd}</Link>
        <Link href="/shop/profile" className="btn-ghost shrink-0">{t.shop.navProfile}</Link>
        <Link href="/shop/poster" className="btn-ghost shrink-0">{t.shop.navPoster}</Link>
        <form action={shopSignOut} className="ml-auto shrink-0">
          <button type="submit" className="btn-ghost">{t.shop.logOut}</button>
        </form>
      </nav>
      {children}
    </div>
  );
}
