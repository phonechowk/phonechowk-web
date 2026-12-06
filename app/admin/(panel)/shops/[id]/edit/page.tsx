import Link from "next/link";
import { notFound } from "next/navigation";
import Form from "@/components/Form";
import FormNotice from "@/components/FormNotice";
import ImagePicker from "@/components/ImagePicker";
import SelectField from "@/components/SelectField";
import SubmitButton from "@/components/SubmitButton";
import { UUID_RE } from "@/lib/format";
import { createSessionClient } from "@/lib/session";
import { t } from "@/lib/strings";
import { adminSaveShop } from "../../actions";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminEditShop({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!UUID_RE.test(id)) notFound();
  const supabase = await createSessionClient();
  const { data: shop } = await supabase
    .from("shops")
    .select("id,name,phone,whatsapp,city_id,area,address,maps_url,about,opens_at,closes_at,weekly_off")
    .eq("id", id)
    .maybeSingle();
  if (!shop) notFound();
  const { data: cities } = await supabase.from("cities").select("id,name").order("name");
  const s = t.shop;

  return (
    <div className="max-w-xl">
      <Link href={`/admin/shops/${id}`} className="font-semibold text-link underline">&larr; Back to shop</Link>
      <h1 className="m-0 mt-3 text-3xl font-extrabold tracking-tight">Edit {shop.name}</h1>
      <p className="mb-5 mt-2 text-muted">Changes go live on the shop page right away. The shop link stays the same, even if you change the name.</p>
      <FormNotice sp={sp} />

      <Form action={adminSaveShop} className="grid gap-4">
        <input type="hidden" name="id" value={shop.id} />
        <div>
          <label className="label" htmlFor="name">{s.shopName}</label>
          <input id="name" name="name" required minLength={2} maxLength={60} data-error={s.errors.shop_name} defaultValue={shop.name} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="phone">{s.shopPhone}</label>
          <input id="phone" name="phone" type="tel" inputMode="numeric" required pattern="03[0-9]{2}[ -]?[0-9]{7}" data-error={s.errors.shop_phone} defaultValue={shop.phone} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="whatsapp">{s.shopWhatsapp}</label>
          <input id="whatsapp" name="whatsapp" type="tel" inputMode="numeric" pattern="(03[0-9]{2}[ -]?[0-9]{7})?" data-error={s.errors.shop_whatsapp} defaultValue={shop.whatsapp ?? ""} className="field" />
        </div>
        <SelectField
          name="city_id"
          label={s.city}
          options={(cities ?? []).map((c: { id: number; name: string }) => ({ value: String(c.id), label: c.name }))}
          defaultValue={String(shop.city_id)}
        />
        <div>
          <label className="label" htmlFor="area">{s.area}</label>
          <input id="area" name="area" required minLength={2} maxLength={60} data-error={s.errors.shop_area} defaultValue={shop.area} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="address">{s.address}</label>
          <input id="address" name="address" maxLength={200} defaultValue={shop.address ?? ""} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="maps_url">{s.mapsUrl}</label>
          <input id="maps_url" name="maps_url" type="url" maxLength={300} data-error={s.errors.shop_maps} defaultValue={shop.maps_url ?? ""} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="about">{s.about}</label>
          <textarea id="about" name="about" rows={3} maxLength={300} defaultValue={shop.about ?? ""} className="field" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="opens_at">{s.opens}</label>
            <input id="opens_at" name="opens_at" type="time" defaultValue={shop.opens_at ?? ""} className="field" />
          </div>
          <div>
            <label className="label" htmlFor="closes_at">{s.closes}</label>
            <input id="closes_at" name="closes_at" type="time" defaultValue={shop.closes_at ?? ""} className="field" />
          </div>
        </div>
        <SelectField
          name="weekly_off"
          label={s.weeklyOff}
          options={[{ value: "", label: s.weeklyOffNone }, ...s.days.map((d, i) => ({ value: String(i), label: d }))]}
          defaultValue={shop.weekly_off != null ? String(shop.weekly_off) : ""}
        />

        <h2 className="mb-0 mt-4 text-xl font-bold">Replace documents (optional)</h2>
        <p className="m-0 text-sm text-muted">Leave a document empty to keep the current one. A replaced document is deleted for good.</p>
        {([["cnic_front", s.cnicFront], ["cnic_back", s.cnicBack], ["shop_photo", s.shopPhoto]] as const).map(([field, label]) => (
          <fieldset key={field} className="m-0 border-0 p-0">
            <legend className="label">{label}</legend>
            <ImagePicker name={field} max={1} maxEdge={1600} maxBytes={800_000} />
          </fieldset>
        ))}

        <SubmitButton pendingText={s.saving} className="btn mt-2">Save changes</SubmitButton>
      </Form>
    </div>
  );
}
