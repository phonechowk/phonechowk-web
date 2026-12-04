import SelectField from "@/components/SelectField";
import SubmitButton from "@/components/SubmitButton";
import ImagePicker from "@/components/ImagePicker";
import { getShopContext } from "@/lib/shopSession";
import { t } from "@/lib/strings";
import { saveShop } from "../../actions";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function SetupPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const { supabase, shop } = await getShopContext();
  const s = t.shop;
  const { data: cities } = await supabase.from("cities").select("id,name").eq("is_active", true).order("name");
  const { data: kyc } = shop
    ? await supabase.from("shop_kyc").select("cnic_front_path,cnic_back_path,shop_photo_path").eq("shop_id", shop.id).maybeSingle()
    : { data: null };
  const err = typeof sp.err === "string" ? (s.errors as Record<string, string>)[sp.err] : null;

  return (
    <div className="max-w-xl">
      <h1 className="m-0 text-3xl font-extrabold tracking-tight">{shop ? s.profileTitle : s.noShopTitle}</h1>
      <p className="mb-5 mt-2 text-muted">{shop ? s.profileSub : s.noShopBody}</p>
      {err && <p role="alert" className="mb-4 rounded-xl border border-line bg-surface p-4 font-semibold">{err}</p>}

      <form action={saveShop} className="grid gap-4">
        <div>
          <label className="label" htmlFor="name">{s.shopName}</label>
          <input id="name" name="name" required minLength={2} maxLength={60} defaultValue={shop?.name} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="phone">{s.shopPhone}</label>
          <input id="phone" name="phone" type="tel" inputMode="numeric" required pattern="03[0-9]{2}[ -]?[0-9]{7}" placeholder={s.shopPhoneHint} defaultValue={shop?.phone} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="whatsapp">{s.shopWhatsapp}</label>
          <input id="whatsapp" name="whatsapp" type="tel" inputMode="numeric" pattern="(03[0-9]{2}[ -]?[0-9]{7})?" defaultValue={shop?.whatsapp ?? ""} className="field" />
        </div>
        <SelectField
          name="city_id"
          label={s.city}
          options={(cities ?? []).map((c: { id: number; name: string }) => ({ value: String(c.id), label: c.name }))}
          defaultValue={shop ? String(shop.city_id) : undefined}
        />
        <div>
          <label className="label" htmlFor="area">{s.area}</label>
          <input id="area" name="area" required minLength={2} maxLength={60} placeholder={s.areaHint} defaultValue={shop?.area} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="address">{s.address}</label>
          <input id="address" name="address" maxLength={200} defaultValue={shop?.address ?? ""} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="maps_url">{s.mapsUrl}</label>
          <input id="maps_url" name="maps_url" type="url" maxLength={300} defaultValue={shop?.maps_url ?? ""} className="field" />
        </div>

        <h2 className="mb-0 mt-4 text-xl font-bold">{s.kycTitle}</h2>
        <p className="m-0 text-sm text-muted">{s.kycSub}</p>
        {(
          [
            ["cnic_front", s.cnicFront, kyc?.cnic_front_path],
            ["cnic_back", s.cnicBack, kyc?.cnic_back_path],
            ["shop_photo", s.shopPhoto, kyc?.shop_photo_path],
          ] as const
        ).map(([field, label, has]) => (
          <fieldset key={field} className="m-0 border-0 p-0">
            <legend className="label">{label}</legend>
            {has && <p className="m-0 mb-2 text-sm text-muted">{s.kycReplaceHint}</p>}
            <ImagePicker name={field} max={1} maxEdge={1600} maxBytes={800_000} required={!has} />
          </fieldset>
        ))}

        <SubmitButton pendingText={s.saving} className="btn mt-2">{shop ? s.saveShop : s.submitShop}</SubmitButton>
      </form>
    </div>
  );
}
