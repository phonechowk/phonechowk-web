import { notFound } from "next/navigation";
import ListingForm, { type FormListing } from "@/components/ListingForm";
import { UUID_RE } from "@/lib/format";
import { requireApprovedShop } from "@/lib/shopSession";
import { listingImageUrl } from "@/lib/supabase";
import { t } from "@/lib/strings";
import { updateListing } from "../../../actions";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function EditPhone({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!UUID_RE.test(id)) notFound();
  const { supabase, shop } = await requireApprovedShop();

  const { data: l } = await supabase
    .from("listings")
    .select("id,brand_id,model,storage_gb,ram_gb,color,condition_score,battery_health,pta,price_pkr,accessories,warranty_note,description,status")
    .eq("id", id)
    .eq("shop_id", shop.id)
    .maybeSingle();
  if (!l || l.status === "removed") notFound();

  const [{ data: brands }, { data: imgs }, { data: priv }] = await Promise.all([
    supabase.from("brands").select("id,name").order("name"),
    supabase.from("listing_images").select("id,path,position").eq("listing_id", id).order("position"),
    supabase.from("listing_private").select("imei").eq("listing_id", id).maybeSingle(),
  ]);
  const err = typeof sp.err === "string" ? (t.shop.errors as Record<string, string>)[sp.err] : null;

  return (
    <div className="max-w-xl">
      <h1 className="m-0 mb-5 text-3xl font-extrabold tracking-tight">{t.shop.editPhone}</h1>
      {err && <p role="alert" className="mb-4 rounded-xl border border-line bg-surface p-4 font-semibold">{err}</p>}
      <ListingForm
        action={updateListing}
        brands={brands ?? []}
        listing={{ ...(l as Omit<FormListing, "imei">), imei: priv?.imei ?? null }}
        images={(imgs ?? []).map((i: { id: string; path: string }) => ({ id: i.id, url: listingImageUrl(i.path) }))}
      />
    </div>
  );
}
