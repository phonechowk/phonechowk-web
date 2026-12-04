import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/session";

export type MyShop = {
  id: string;
  name: string;
  phone: string;
  whatsapp: string | null;
  city_id: number;
  area: string;
  address: string | null;
  maps_url: string | null;
  status: "pending" | "approved" | "rejected" | "suspended";
  rejection_reason: string | null;
};

// Who is logged in, and which shop is theirs. Sends visitors who are not logged in to the login page.
// Row Level Security makes sure a shop can only ever read and change its own rows.
export async function getShopContext() {
  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/shop/login");
  const { data } = await supabase
    .from("shops")
    .select("id,name,phone,whatsapp,city_id,area,address,maps_url,status,rejection_reason")
    .eq("owner_id", user.id)
    .maybeSingle();
  return { supabase, user, shop: (data as MyShop | null) ?? null };
}

export async function requireApprovedShop() {
  const ctx = await getShopContext();
  if (!ctx.shop) redirect("/shop/setup");
  if (ctx.shop.status !== "approved") redirect("/shop?err=not_approved");
  return { ...ctx, shop: ctx.shop };
}
