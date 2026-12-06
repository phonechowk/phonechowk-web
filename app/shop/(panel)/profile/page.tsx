import Link from "next/link";
import { redirect } from "next/navigation";
import Form from "@/components/Form";
import FormNotice from "@/components/FormNotice";
import ImagePicker from "@/components/ImagePicker";
import SelectField from "@/components/SelectField";
import SubmitButton from "@/components/SubmitButton";
import { waLink } from "@/lib/format";
import { SUPPORT_WHATSAPP } from "@/lib/site";
import { getShopContext } from "@/lib/shopSession";
import { listingImageUrl } from "@/lib/supabase";
import { fmt, t } from "@/lib/strings";
import { saveProfile } from "../../actions";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Profile of an APPROVED shop. (Shops still waiting for approval use /shop/setup, which also has the documents.)
export default async function ProfilePage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const { supabase, shop } = await getShopContext();
  if (!shop || shop.status !== "approved") redirect("/shop/setup");
  const s = t.shop;
  const { data: extra } = await supabase
    .from("shops")
    .select("about,logo_path,opens_at,closes_at,weekly_off,cities(name)")
    .eq("id", shop.id)
    .maybeSingle();
  const e = (extra ?? {}) as { about?: string | null; logo_path?: string | null; opens_at?: string | null; closes_at?: string | null; weekly_off?: number | null; cities?: { name: string } | { name: string }[] | null };
  const city = Array.isArray(e.cities) ? e.cities[0]?.name : e.cities?.name;
  const ok = typeof sp.ok === "string" ? s.saved : null;

  return (
    <div className="max-w-xl">
      <h1 className="m-0 text-3xl font-extrabold tracking-tight">{s.profileTitle}</h1>
      <p className="mb-5 mt-2 text-muted">{s.profileEditSub}</p>
      <FormNotice sp={sp} />
      {ok && <p role="status" className="mb-4 rounded-xl border border-line bg-surface p-4 font-semibold">{ok}</p>}

      <Form action={saveProfile} className="grid gap-4">
        <fieldset className="m-0 border-0 p-0">
          <legend className="label">{s.logo}</legend>
          <p className="m-0 mb-2 text-sm text-muted">{s.logoHint}</p>
          <ImagePicker
            name="logo"
            max={1}
            maxEdge={600}
            maxBytes={150_000}
            square
            removeName="remove_logo"
            existing={e.logo_path ? [{ id: "logo", url: listingImageUrl(e.logo_path) }] : []}
          />
        </fieldset>
        <div>
          <label className="label" htmlFor="phone">{s.shopPhone}</label>
          <input id="phone" name="phone" type="tel" inputMode="numeric" required pattern="03[0-9]{2}[ -]?[0-9]{7}" placeholder={s.shopPhoneHint} data-error={s.errors.shop_phone} defaultValue={shop.phone} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="whatsapp">{s.shopWhatsapp}</label>
          <input id="whatsapp" name="whatsapp" type="tel" inputMode="numeric" pattern="(03[0-9]{2}[ -]?[0-9]{7})?" data-error={s.errors.shop_whatsapp} defaultValue={shop.whatsapp ?? ""} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="area">{s.area}</label>
          <input id="area" name="area" required minLength={2} maxLength={60} placeholder={s.areaHint} data-error={s.errors.shop_area} defaultValue={shop.area} className="field" />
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
          <textarea id="about" name="about" rows={3} maxLength={300} placeholder={s.aboutHint} defaultValue={e.about ?? ""} className="field" />
        </div>

        <h2 className="mb-0 mt-2 text-xl font-bold">{s.hours}</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="opens_at">{s.opens}</label>
            <input id="opens_at" name="opens_at" type="time" defaultValue={e.opens_at ?? ""} className="field" />
          </div>
          <div>
            <label className="label" htmlFor="closes_at">{s.closes}</label>
            <input id="closes_at" name="closes_at" type="time" defaultValue={e.closes_at ?? ""} className="field" />
          </div>
        </div>
        <SelectField
          name="weekly_off"
          label={s.weeklyOff}
          options={[{ value: "", label: s.weeklyOffNone }, ...s.days.map((d, i) => ({ value: String(i), label: d }))]}
          defaultValue={e.weekly_off != null ? String(e.weekly_off) : ""}
        />

        <SubmitButton pendingText={s.saving} className="btn mt-2">{s.saveShop}</SubmitButton>
      </Form>

      <div className="mt-8 rounded-2xl border border-line bg-surface p-4">
        <h2 className="m-0 text-lg font-bold">{s.lockedTitle}</h2>
        <p className="m-0 mt-1 text-sm text-muted">
          {shop.name}{city ? `, ${city}` : ""}. {s.lockedBody}
        </p>
        <a
          className="btn-ghost mt-3"
          href={waLink(SUPPORT_WHATSAPP, fmt(s.lockedMessage, { name: shop.name }))}
          target="_blank"
          rel="noopener noreferrer"
        >
          {s.lockedCta}
        </a>
      </div>
      <p className="mt-4"><Link href="/shop" className="font-semibold text-link underline">&larr; {s.navDashboard}</Link></p>
    </div>
  );
}
