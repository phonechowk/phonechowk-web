import FormNotice from "@/components/FormNotice";
import ListingForm, { type FormListing } from "@/components/ListingForm";
import { UUID_RE } from "@/lib/format";
import { requireApprovedShop } from "@/lib/shopSession";
import { t } from "@/lib/strings";
import { createListing } from "../../../actions";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function NewPhone({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const { supabase, shop } = await requireApprovedShop();
  const { data: brands } = await supabase.from("brands").select("id,name").order("name");
  // "Duplicate": start from a copy of another of my phones (photos and IMEI are never copied).
  let prefill: FormListing | undefined;
  const from = typeof sp.from === "string" && UUID_RE.test(sp.from) ? sp.from : null;
  if (from) {
    const { data } = await supabase
      .from("listings")
      .select("id,brand_id,model,storage_gb,ram_gb,ram_extra_gb,compare_price_pkr,color,condition_score,battery_health,pta,network_lock,model_origin,checks,video_id,price_pkr,accessories,warranty_note,description,status")
      .eq("id", from)
      .eq("shop_id", shop.id)
      .maybeSingle();
    if (data) prefill = { ...(data as Omit<FormListing, "imei">), imei: null };
  }
  return (
    <div className="max-w-xl">
      <h1 className="m-0 mb-5 text-3xl font-extrabold tracking-tight">{prefill ? t.shop.duplicateTitle : t.shop.addTitle}</h1>
      {prefill && <p className="mb-4 mt-0 text-muted">{t.shop.duplicateNote}</p>}
      <FormNotice sp={sp} />
      <ListingForm action={createListing} brands={brands ?? []} prefill={prefill} />
    </div>
  );
}
