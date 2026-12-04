import ListingForm from "@/components/ListingForm";
import { requireApprovedShop } from "@/lib/shopSession";
import { t } from "@/lib/strings";
import { createListing } from "../../../actions";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function NewPhone({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const { supabase } = await requireApprovedShop();
  const { data: brands } = await supabase.from("brands").select("id,name").order("name");
  const err = typeof sp.err === "string" ? (t.shop.errors as Record<string, string>)[sp.err] : null;
  return (
    <div className="max-w-xl">
      <h1 className="m-0 mb-5 text-3xl font-extrabold tracking-tight">{t.shop.addTitle}</h1>
      {err && <p role="alert" className="mb-4 rounded-xl border border-line bg-surface p-4 font-semibold">{err}</p>}
      <ListingForm action={createListing} brands={brands ?? []} />
    </div>
  );
}
