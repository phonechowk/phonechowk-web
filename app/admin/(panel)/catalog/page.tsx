import { createSessionClient } from "@/lib/session";
import { addBrand, addCity, addModel, removeModel, setCityActive } from "./actions";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Message codes (from the address) to text. Only these fixed texts can ever be shown.
const OK: Record<string, string> = {
  city_added: "City added. It is switched off until you turn it on.",
  city_on: "City switched on. It now shows in the website filters.",
  city_off: "City switched off.",
  brand_added: "Brand added.",
  model_added: "Model added.",
  model_removed: "Model removed.",
};
const ERR: Record<string, string> = {
  bad_name: "Use 2 to 40 characters: English letters, numbers, spaces, . + or -",
  exists: "That already exists.",
  no_access: "This login is not an admin.",
  failed: "Something went wrong. Please try again.",
};

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export default async function CatalogPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const ok = OK[first(sp.ok) ?? ""];
  const err = ERR[first(sp.err) ?? ""];

  const supabase = await createSessionClient();
  const [cities, brands, models] = await Promise.all([
    supabase.from("cities").select("id, name, slug, is_active").order("name"),
    supabase.from("brands").select("id, name, slug").order("name"),
    supabase.from("models").select("id, name, brand_id").order("name"),
  ]);

  const modelsByBrand = new Map<number, { id: number; name: string }[]>();
  for (const m of models.data ?? []) {
    const list = modelsByBrand.get(m.brand_id) ?? [];
    list.push({ id: m.id, name: m.name });
    modelsByBrand.set(m.brand_id, list);
  }

  const card = "rounded-2xl border border-line bg-surface p-4";

  return (
    <div className="grid gap-6">
      <h1 className="m-0 text-3xl font-extrabold tracking-tight">Catalog</h1>

      {ok && <p role="status" className="m-0 rounded-xl border border-brand bg-soft p-4 font-semibold">{ok}</p>}
      {err && <p role="alert" className="m-0 rounded-xl border border-line bg-surface p-4 font-semibold">{err}</p>}

      <section className={card}>
        <h2 className="m-0 text-xl font-bold">Cities</h2>
        <p className="mb-3 mt-1 text-sm text-muted">
          Only cities that are switched on appear on the website. When two or more are on, a City dropdown appears
          by itself.
        </p>
        <ul className="m-0 grid list-none gap-2 p-0">
          {(cities.data ?? []).map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-bg px-4 py-2">
              <span className="font-semibold">
                {c.name} <span className="text-sm font-normal text-muted">{c.is_active ? "On" : "Off"}</span>
              </span>
              <form action={setCityActive}>
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="active" value={c.is_active ? "0" : "1"} />
                <button type="submit" className="btn-ghost">{c.is_active ? "Switch off" : "Switch on"}</button>
              </form>
            </li>
          ))}
        </ul>
        <form action={addCity} className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1 basis-48">
            <label className="label" htmlFor="city-name">New city</label>
            <input id="city-name" name="name" required minLength={2} maxLength={40} className="field" placeholder="Karachi" />
          </div>
          <button type="submit" className="btn">Add city</button>
        </form>
      </section>

      <section className={card}>
        <h2 className="m-0 text-xl font-bold">Brands</h2>
        <p className="mb-3 mt-1 text-sm text-muted">{(brands.data ?? []).map((b) => b.name).join(", ")}</p>
        <form action={addBrand} className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1 basis-48">
            <label className="label" htmlFor="brand-name">New brand</label>
            <input id="brand-name" name="name" required minLength={2} maxLength={40} className="field" placeholder="Motorola" />
          </div>
          <button type="submit" className="btn">Add brand</button>
        </form>
      </section>

      <section className={card}>
        <h2 className="m-0 text-xl font-bold">Models</h2>
        {models.error ? (
          <p role="alert" className="mb-0 mt-2 rounded-xl border border-dashed border-brand bg-soft p-3 font-semibold">
            The models table is missing. Run the SQL file sql/002_admin_models_demo.sql in Supabase first.
          </p>
        ) : (
          <>
            <p className="mb-3 mt-1 text-sm text-muted">Shops will pick a model from this list when they add a phone.</p>
            <form action={addModel} className="mb-4 grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
              <div>
                <label className="label" htmlFor="model-brand">Brand</label>
                <select id="model-brand" name="brand_id" required className="field">
                  {(brands.data ?? []).map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="model-name">Model name</label>
                <input id="model-name" name="name" required minLength={2} maxLength={40} className="field" placeholder="Galaxy A34" />
              </div>
              <button type="submit" className="btn">Add model</button>
            </form>

            {(brands.data ?? [])
              .filter((b) => modelsByBrand.has(b.id))
              .map((b) => (
                <div key={b.id} className="mb-3">
                  <h3 className="m-0 mb-1 text-base font-bold">{b.name}</h3>
                  <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                    {(modelsByBrand.get(b.id) ?? []).map((m) => (
                      <li key={m.id}>
                        <form action={removeModel} className="inline-flex items-center gap-1 rounded-full border border-line bg-bg py-1 pl-4 pr-1 text-sm font-semibold">
                          {m.name}
                          <input type="hidden" name="id" value={m.id} />
                          <button type="submit" aria-label={`Remove ${b.name} ${m.name}`} className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-soft">
                            &times;
                          </button>
                        </form>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            {(models.data ?? []).length === 0 && <p className="m-0 text-sm text-muted">No models yet.</p>}
          </>
        )}
      </section>
    </div>
  );
}
