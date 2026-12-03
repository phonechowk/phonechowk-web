import CollapsibleFilters from "./CollapsibleFilters";
import { CONDITION_OPTIONS, STORAGE_OPTIONS, hasActiveFilters } from "@/lib/filters";
import { fmt, t } from "@/lib/strings";
import type { Brand, Filters } from "@/lib/types";

// A plain HTML form with method="get": works without JavaScript, which helps on
// slow connections. Submitting it just reloads /phones with the chosen filters in the address.
export default function FilterBar({ brands, f }: { brands: Brand[]; f: Filters }) {
  return (
    <CollapsibleFilters title={t.browse.filters} activeFilters={hasActiveFilters(f)}>
      <form method="get" action="/phones" className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="label" htmlFor="city">{t.browse.city}</label>
          <select id="city" className="field" disabled defaultValue="thatta">
            <option value="thatta">{t.browse.cityValue}</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="brand">{t.filters.brand}</label>
          <select id="brand" name="brand" className="field" defaultValue={f.brand ?? ""}>
            <option value="">{t.filters.anyBrand}</option>
            {brands.map((b) => (
              <option key={b.slug} value={b.slug}>{b.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="storage">{t.filters.storage}</label>
          <select id="storage" name="storage" className="field" defaultValue={f.storage ?? ""}>
            <option value="">{t.filters.anyStorage}</option>
            {STORAGE_OPTIONS.map((s) => (
              <option key={s} value={s}>{fmt(t.filters.storageOption, { n: s })}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="min">{t.filters.priceMin}</label>
          <input id="min" name="min" type="number" inputMode="numeric" min={0} step={500} className="field" defaultValue={f.min ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="max">{t.filters.priceMax}</label>
          <input id="max" name="max" type="number" inputMode="numeric" min={0} step={500} className="field" defaultValue={f.max ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="condition">{t.filters.condition}</label>
          <select id="condition" name="condition" className="field" defaultValue={f.condition ?? ""}>
            <option value="">{t.filters.anyCondition}</option>
            {CONDITION_OPTIONS.map((c) => (
              <option key={c} value={c}>{fmt(t.filters.conditionMin, { n: c })}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="pta">{t.filters.pta}</label>
          <select id="pta" name="pta" className="field" defaultValue={f.pta ?? ""}>
            <option value="">{t.filters.anyPta}</option>
            <option value="pta_approved">{t.pta.pta_approved}</option>
            <option value="non_pta">{t.pta.non_pta}</option>
            <option value="unknown">{t.pta.unknown}</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="sort">{t.filters.sort}</label>
          <select id="sort" name="sort" className="field" defaultValue={f.sort}>
            <option value="newest">{t.sort.newest}</option>
            <option value="price_asc">{t.sort.price_asc}</option>
            <option value="price_desc">{t.sort.price_desc}</option>
          </select>
        </div>
        <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-1">
          <button type="submit" className="btn">{t.browse.apply}</button>
          {hasActiveFilters(f) && (
            <a href="/phones" className="btn-ghost">{t.browse.reset}</a>
          )}
        </div>
      </form>
    </CollapsibleFilters>
  );
}
