import Form from "@/components/Form";
import { createSessionClient } from "@/lib/session";
import { addBrand, addCity, setCityActive } from "./actions";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Message codes (from the address) to text. Only these fixed texts can ever be shown.
const OK: Record<string, string> = {
  city_added: "City added. It is switched off until you turn it on.",
  city_on: "City switched on. It now shows in the website filters.",
  city_off: "City switched off.",
  brand_added: "Brand added.",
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
  const [cities, brands] = await Promise.all([
    supabase.from("cities").select("id, name, slug, is_active").order("name"),
    supabase.from("brands").select("id, name, slug").order("name"),
  ]);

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
        <Form action={addCity} className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1 basis-48">
            <label className="label" htmlFor="city-name">New city</label>
            <input id="city-name" name="name" required minLength={2} maxLength={40} className="field" placeholder="Karachi" data-error="Type the city name (at least 2 letters)." />
          </div>
          <button type="submit" className="btn">Add city</button>
        </Form>
      </section>

      <section className={card}>
        <h2 className="m-0 text-xl font-bold">Brands</h2>
        <p className="mb-1 mt-1 text-sm text-muted">Shops type the model themselves, so you only manage brands here.</p>
        <p className="mb-3 mt-1 text-sm text-muted">{(brands.data ?? []).map((b) => b.name).join(", ")}</p>
        <Form action={addBrand} className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1 basis-48">
            <label className="label" htmlFor="brand-name">New brand</label>
            <input id="brand-name" name="name" required minLength={2} maxLength={40} className="field" placeholder="Motorola" data-error="Type the brand name (at least 2 letters)." />
          </div>
          <button type="submit" className="btn">Add brand</button>
        </Form>
      </section>
    </div>
  );
}
