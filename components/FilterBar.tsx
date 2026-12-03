import Link from "next/link";
import type { ReactNode } from "react";
import CollapsibleFilters from "./CollapsibleFilters";
import Pill from "./Pill";
import {
  CONDITION_OPTIONS,
  PRICE_PRESETS,
  PTA_VALUES,
  SORT_VALUES,
  STORAGE_OPTIONS,
  buildHref,
  hasActiveFilters,
} from "@/lib/filters";
import { formatPkr } from "@/lib/format";
import { fmt, t } from "@/lib/strings";
import type { Brand, Filters } from "@/lib/types";

function priceLabel(min?: number, max?: number): string {
  if (min !== undefined && max !== undefined) {
    return fmt(t.filters.priceBetween, { a: formatPkr(min), b: formatPkr(max) });
  }
  if (max !== undefined) return fmt(t.filters.priceUpTo, { n: formatPkr(max) });
  return fmt(t.filters.priceFrom, { n: formatPkr(min ?? 0) });
}

// A labelled row of pills. On phones the row scrolls sideways; on larger screens it wraps.
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="mb-2 text-sm font-bold">{title}</p>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap">{children}</div>
    </div>
  );
}

export default function FilterBar({ brands, f }: { brands: Brand[]; f: Filters }) {
  // Pills shown above the results for every filter that is switched on. Tap one to remove it.
  const active: { key: string; label: string; href: string }[] = [];
  if (f.brand) {
    active.push({ key: "brand", label: brands.find((b) => b.slug === f.brand)?.name ?? f.brand, href: buildHref(f, { brand: null }) });
  }
  if (f.min !== undefined || f.max !== undefined) {
    active.push({ key: "price", label: priceLabel(f.min, f.max), href: buildHref(f, { min: null, max: null }) });
  }
  if (f.storage) {
    active.push({ key: "storage", label: fmt(t.filters.storageOption, { n: f.storage }), href: buildHref(f, { storage: null }) });
  }
  if (f.condition) {
    active.push({ key: "condition", label: fmt(t.filters.conditionMin, { n: f.condition }), href: buildHref(f, { condition: null }) });
  }
  if (f.pta) {
    active.push({ key: "pta", label: t.pta[f.pta], href: buildHref(f, { pta: null }) });
  }
  if (f.sort !== "newest") {
    active.push({ key: "sort", label: t.sort[f.sort], href: buildHref(f, { sort: "newest" }) });
  }

  return (
    <section aria-label={t.browse.filters}>
      {active.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label={t.filters.active}>
          {active.map((a) => (
            <Pill key={a.key} href={a.href} selected removable label={fmt(t.filters.remove, { name: a.label })}>
              {a.label}
            </Pill>
          ))}
          <Link href="/phones" className="inline-flex min-h-12 items-center px-2 text-sm font-semibold text-link underline">
            {t.filters.clearAll}
          </Link>
        </div>
      )}

      <CollapsibleFilters title={t.browse.filters} activeFilters={hasActiveFilters(f)}>
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-5">
          <Group title={t.browse.city}>
            {/* Thatta is the only city for now, so this is a fixed label, not a link */}
            <span className="inline-flex min-h-12 items-center rounded-full border-2 border-brand bg-brand px-4 text-sm font-semibold text-[#14181f]">
              {t.browse.cityValue}
            </span>
            <span className="inline-flex min-h-12 items-center text-sm text-muted">{t.filters.cityNote}</span>
          </Group>

          <Group title={t.filters.brand}>
            <Pill href={buildHref(f, { brand: null })} selected={!f.brand}>{t.filters.all}</Pill>
            {brands.map((b) => (
              <Pill key={b.slug} href={buildHref(f, { brand: f.brand === b.slug ? null : b.slug })} selected={f.brand === b.slug}>
                {b.name}
              </Pill>
            ))}
          </Group>

          <Group title={t.filters.price}>
            {PRICE_PRESETS.map((p) => {
              const on = f.min === p.min && f.max === p.max;
              return (
                <Pill
                  key={`${p.min ?? 0}-${p.max ?? "up"}`}
                  href={buildHref(f, on ? { min: null, max: null } : { min: p.min ?? null, max: p.max ?? null })}
                  selected={on}
                >
                  {priceLabel(p.min, p.max)}
                </Pill>
              );
            })}
          </Group>

          <Group title={t.filters.storage}>
            {STORAGE_OPTIONS.map((s) => (
              <Pill key={s} href={buildHref(f, { storage: f.storage === s ? null : s })} selected={f.storage === s}>
                {fmt(t.filters.storageOption, { n: s })}
              </Pill>
            ))}
          </Group>

          <Group title={t.filters.condition}>
            {CONDITION_OPTIONS.map((c) => (
              <Pill key={c} href={buildHref(f, { condition: f.condition === c ? null : c })} selected={f.condition === c}>
                {fmt(t.filters.conditionPill, { n: c })}
              </Pill>
            ))}
          </Group>

          <Group title={t.filters.pta}>
            {PTA_VALUES.map((p) => (
              <Pill key={p} href={buildHref(f, { pta: f.pta === p ? null : p })} selected={f.pta === p}>
                {t.pta[p]}
              </Pill>
            ))}
          </Group>

          <Group title={t.filters.sort}>
            {SORT_VALUES.map((s) => (
              <Pill key={s} href={buildHref(f, { sort: s })} selected={f.sort === s}>
                {t.sort[s]}
              </Pill>
            ))}
          </Group>

          {/* Own price range. A plain form: works without JavaScript. */}
          <form method="get" action="/phones" className="grid gap-3 sm:grid-cols-3">
            {f.brand && <input type="hidden" name="brand" value={f.brand} />}
            {f.storage && <input type="hidden" name="storage" value={f.storage} />}
            {f.condition && <input type="hidden" name="condition" value={f.condition} />}
            {f.pta && <input type="hidden" name="pta" value={f.pta} />}
            {f.sort !== "newest" && <input type="hidden" name="sort" value={f.sort} />}
            <div>
              <label className="label" htmlFor="min">{t.filters.priceMin}</label>
              <input id="min" name="min" type="number" inputMode="numeric" min={0} step={500} className="field" defaultValue={f.min ?? ""} />
            </div>
            <div>
              <label className="label" htmlFor="max">{t.filters.priceMax}</label>
              <input id="max" name="max" type="number" inputMode="numeric" min={0} step={500} className="field" defaultValue={f.max ?? ""} />
            </div>
            <div className="flex items-end">
              <button type="submit" className="btn w-full sm:w-auto">{t.filters.apply}</button>
            </div>
          </form>
        </div>
      </CollapsibleFilters>
    </section>
  );
}
