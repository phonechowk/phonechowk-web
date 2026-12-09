import Form from "@/components/Form";
import ImagePicker from "@/components/ImagePicker";
import PriceFields from "@/components/PriceFields";
import SelectField from "@/components/SelectField";
import TickGroup from "@/components/TickGroup";
import SubmitButton from "@/components/SubmitButton";
import { youtubeLink } from "@/lib/youtube";
import { LOCKS, ORIGINS, type Check } from "@/lib/phoneDetails";
import { fmt, t } from "@/lib/strings";

export type FormListing = {
  id: string;
  brand_id: number;
  model: string;
  storage_gb: number | null;
  ram_gb: number | null;
  ram_extra_gb: number | null;
  compare_price_pkr: number | null;
  color: string | null;
  condition_score: number;
  battery_health: number | null;
  pta: string;
  network_lock: string | null;
  model_origin: string | null;
  checks: string[] | null;
  price_pkr: number;
  accessories: string | null;
  warranty_note: string | null;
  description: string | null;
  video_id: string | null;
  status: string;
  imei: string | null;
};

const STORAGE = [8, 16, 32, 64, 128, 256, 512, 1024];
const RAM = [1, 2, 3, 4, 6, 8, 12, 16];

// One form for both "Add a phone" and "Edit phone".
export default function ListingForm({
  action,
  brands,
  listing,
  prefill,
  images = [],
}: {
  action: (fd: FormData) => void | Promise<void>;
  brands: { id: number; name: string }[];
  listing?: FormListing; // editing this phone
  prefill?: FormListing; // new phone that starts as a copy of this one (no photos, no IMEI)
  images?: { id: string; url: string }[];
}) {
  const s = t.shop;
  const notSet = { value: "", label: s.notSet };
  const src = listing ?? prefill; // where the starting values come from
  return (
    <Form action={action} warnUnsaved className="grid gap-5">
      {listing && <input type="hidden" name="id" value={listing.id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          name="brand_id"
          label={s.brand}
          options={brands.map((b) => ({ value: String(b.id), label: b.name }))}
          defaultValue={src ? String(src.brand_id) : undefined}
        />
        <div>
          <label className="label" htmlFor="model">{s.model}</label>
          <input id="model" name="model" required minLength={2} maxLength={60} data-error={s.errors.ph_model} placeholder={s.modelHint} defaultValue={src?.model} className="field" />
        </div>
        <SelectField
          name="storage"
          label={s.storage}
          options={[notSet, ...STORAGE.map((n) => ({ value: String(n), label: fmt(t.filters.storageOption, { n }) }))]}
          defaultValue={src?.storage_gb ? String(src.storage_gb) : ""}
        />
        <SelectField
          name="ram"
          label={s.ram}
          options={[notSet, ...RAM.map((n) => ({ value: String(n), label: fmt(t.filters.storageOption, { n }) }))]}
          defaultValue={src?.ram_gb ? String(src.ram_gb) : ""}
        />
        <SelectField
          name="ram_extra"
          label={s.ramExtra}
          options={[notSet, ...[1, 2, 3, 4, 6, 8, 12, 16].map((n) => ({ value: String(n), label: fmt(t.filters.storageOption, { n }) }))]}
          defaultValue={src?.ram_extra_gb ? String(src.ram_extra_gb) : ""}
        />
        <div>
          <label className="label" htmlFor="color">{s.colour}</label>
          <input id="color" name="color" maxLength={30} defaultValue={src?.color ?? ""} className="field" />
        </div>
        <SelectField
          name="condition"
          label={s.condition}
          options={[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: fmt(s.conditionOption, { n }) }))}
          defaultValue={String(src?.condition_score ?? 8)}
        />
        <div>
          <label className="label" htmlFor="battery">{s.battery}</label>
          <input id="battery" name="battery" type="number" inputMode="numeric" min={1} max={100} data-error={s.errors.ph_battery} defaultValue={src?.battery_health ?? ""} className="field" />
        </div>
        <SelectField
          name="pta"
          label={s.pta}
          options={(["pta_approved", "non_pta", "unknown"] as const).map((k) => ({ value: k, label: t.pta[k] }))}
          defaultValue={src?.pta ?? "unknown"}
        />
        <SelectField
          name="network_lock"
          label={t.details.lock}
          options={[notSet, ...LOCKS.map((k) => ({ value: k, label: t.details.locks[k] }))]}
          defaultValue={src?.network_lock ?? ""}
        />
        <SelectField
          name="model_origin"
          label={t.details.origin}
          options={[notSet, ...ORIGINS.map((k) => ({ value: k, label: t.details.origins[k] }))]}
          defaultValue={src?.model_origin ?? ""}
        />
        <PriceFields price={src?.price_pkr} compare={src?.compare_price_pkr} />
        <div>
          <label className="label" htmlFor="accessories">{s.accessories}</label>
          <input id="accessories" name="accessories" maxLength={150} placeholder={s.accessoriesHint} defaultValue={src?.accessories ?? ""} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="warranty">{s.warranty}</label>
          <input id="warranty" name="warranty" maxLength={100} defaultValue={src?.warranty_note ?? ""} className="field" />
        </div>
      </div>

      <TickGroup selected={(src?.checks ?? []) as Check[]} />

      <div>
        <label className="label" htmlFor="description">{s.description}</label>
        <textarea id="description" name="description" rows={4} maxLength={1000} defaultValue={src?.description ?? ""} className="field" />
      </div>
      <div>
        <label className="label" htmlFor="video_url">{s.videoLabel}</label>
        <input
          id="video_url"
          name="video_url"
          inputMode="url"
          autoComplete="off"
          maxLength={200}
          pattern="(https?://)?([a-zA-Z0-9-]+\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)/.+"
          data-error={s.errors.ph_video}
          placeholder="https://youtu.be/..."
          defaultValue={src?.video_id ? youtubeLink(src.video_id) : ""}
          className="field"
        />
        <p className="m-0 mt-1 text-sm text-muted">{s.videoHint}</p>
      </div>
      <div>
        <label className="label" htmlFor="imei">{s.imei}</label>
        <input id="imei" name="imei" inputMode="numeric" pattern="[0-9 ]{15,17}" maxLength={17} data-error={s.errors.ph_imei} defaultValue={listing?.imei ?? ""} className="field" />
        <p className="m-0 mt-1 text-sm text-muted">{s.imeiHint}</p>
      </div>

      <fieldset className="m-0 border-0 p-0">
        <legend className="label">{s.photos}</legend>
        <p className="m-0 mb-2 text-sm text-muted">{s.photosHint}</p>
        <ImagePicker name="photos" max={5} existing={images} requiredOnIntent="publish" errorText={s.needPhoto} />
      </fieldset>

      <div className="flex flex-wrap gap-3">
        {listing && listing.status !== "draft" ? (
          <SubmitButton name="intent" value="save" pendingText={s.saving}>{s.saveChanges}</SubmitButton>
        ) : (
          <>
            <SubmitButton name="intent" value="publish" pendingText={s.saving}>{s.publish}</SubmitButton>
            <SubmitButton name="intent" value="save" pendingText={s.saving} className="btn-ghost">{s.saveDraft}</SubmitButton>
          </>
        )}
      </div>
    </Form>
  );
}
