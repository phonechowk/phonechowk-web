import Link from "next/link";
import Dropdown from "./Dropdown";
import Option from "./Option";
import NearMe from "./NearMe";
import Pill from "./Pill";
import SearchButton from "./SearchButton";
import { CITY_COORDS } from "@/lib/pk-cities";
import { LOCKS, ORIGINS } from "@/lib/phoneDetails";
import {
  CONDITION_OPTIONS,
  PRICE_PRESETS,
  PTA_VALUES,
  RAM_OPTIONS,
  SORT_VALUES,
  STORAGE_OPTIONS,
  buildHref,
  citySlugs,
} from "@/lib/filters";
import { formatPkr } from "@/lib/format";
import { fmt, t } from "@/lib/strings";
import type { Brand, City, Filters } from "@/lib/types";

function priceLabel(min?: number, max?: number): string {
  if (min !== undefined && max !== undefined) {
    return fmt(t.filters.priceBetween, { a: formatPkr(min), b: formatPkr(max) });
  }
  if (max !== undefined) return fmt(t.filters.priceUpTo, { n: formatPkr(max) });
  return fmt(t.filters.priceFrom, { n: formatPkr(min ?? 0) });
}

// Left-list helpers (desktop). Plain links, so they work without JavaScript.
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details open className="border-b border-line py-3">
      <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between font-bold [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden="true" className="text-muted">&#9662;</span>
      </summary>
      <div className="mt-1 grid">{children}</div>
    </details>
  );
}
function Row({ href, selected, children }: { href: string; selected: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      prefetch={false}
      scroll={false}
      aria-current={selected ? "true" : undefined}
      className={`flex min-h-10 items-center gap-3 rounded-lg px-2 text-sm no-underline hover:bg-soft ${selected ? "bg-soft font-bold text-ink" : "text-ink"}`}
    >
      <span aria-hidden="true" className={`h-4 w-4 shrink-0 rounded-full border-2 ${selected ? "border-brand bg-brand" : "border-line"}`} />
      <span>{children}</span>
    </Link>
  );
}

export default function FilterBar({
  brands,
  cities,
  f,
  part = "top",
}: {
  brands: Brand[];
  cities: City[];
  f: Filters;
  // "top": search, near me, phone dropdowns, active pills. "side": the left filter list (desktop only).
  part?: "top" | "side";
}) {
  const pickedCities = cities.filter((c) => citySlugs(f.city).includes(c.slug));
  const city = pickedCities.length > 0 ? { name: pickedCities.map((c) => c.name).join(", ") } : undefined;
  const brand = brands.find((b) => b.slug === f.brand);
  const hasPrice = f.min !== undefined || f.max !== undefined;

  // Pills for every filter that is switched on. They sit in ONE line that scrolls
  // sideways (like breadcrumbs). Tap a pill to remove that filter.
  const active: { key: string; label: string; href: string }[] = [];
  if (f.q) active.push({ key: "q", label: fmt(t.filters.searchPill, { q: f.q }), href: buildHref(f, { q: null }) });
  if (city) active.push({ key: "city", label: city.name, href: buildHref(f, { city: "all" }) });
  if (brand) active.push({ key: "brand", label: brand.name, href: buildHref(f, { brand: null }) });
  if (hasPrice) active.push({ key: "price", label: priceLabel(f.min, f.max), href: buildHref(f, { min: null, max: null }) });
  if (f.storage) active.push({ key: "storage", label: fmt(t.filters.storageOption, { n: f.storage }), href: buildHref(f, { storage: null }) });
  if (f.ram) active.push({ key: "ram", label: fmt(t.filters.ramOption, { n: f.ram }), href: buildHref(f, { ram: null }) });
  if (f.condition) active.push({ key: "condition", label: fmt(t.filters.conditionMin, { n: f.condition }), href: buildHref(f, { condition: null }) });
  if (f.lock) active.push({ key: "lock", label: t.details.locks[f.lock], href: buildHref(f, { lock: null }) });
  if (f.origin) active.push({ key: "origin", label: fmt(t.details.originShort, { o: t.details.origins[f.origin] }), href: buildHref(f, { origin: null }) });
  if (f.pta) active.push({ key: "pta", label: t.pta[f.pta], href: buildHref(f, { pta: null }) });
  if (f.sort !== "newest") active.push({ key: "sort", label: t.sort[f.sort], href: buildHref(f, { sort: "newest" }) });

  // Keep the other filters when searching (they travel as hidden fields of the search form).
  const keep: [string, string | number | undefined][] = [
    ["city", f.city], ["brand", f.brand], ["min", f.min], ["max", f.max],
    ["storage", f.storage], ["ram", f.ram], ["condition", f.condition], ["pta", f.pta], ["lock", f.lock], ["origin", f.origin],
    ["sort", f.sort === "newest" ? undefined : f.sort],
  ];

  // "Near me" needs a known location for each city (see lib/pk-cities.ts).
  const located = cities.flatMap((c) => (CITY_COORDS[c.slug] ? [{ slug: c.slug, name: c.name, lat: CITY_COORDS[c.slug][0], lng: CITY_COORDS[c.slug][1] }] : []));

  if (part === "side") {
    const hidden = (skip: string[]) => keep.filter(([k]) => !skip.includes(k)).map(([k, v]) => v !== undefined && <input key={k} type="hidden" name={k} value={String(v)} />);
    return (
      <nav aria-label={t.browse.filters} className="slim-scroll pr-1">
        <div className="flex items-center justify-between">
          <h2 className="m-0 text-lg font-extrabold">{t.browse.filters}</h2>
          {active.length > 0 && (
            <Link href={city ? "/phones?city=all" : "/phones"} className="text-sm font-semibold text-link underline">{t.filters.clearAll}</Link>
          )}
        </div>
        {cities.length > 1 && (
          <Section title={t.browse.city}>
            <Row href={buildHref(f, { city: "all" })} selected={!city}>{t.filters.all}</Row>
            {cities.map((c) => <Row key={c.slug} href={buildHref(f, { city: c.slug })} selected={f.city === c.slug}>{c.name}</Row>)}
          </Section>
        )}
        <Section title={t.filters.brand}>
          <div className="grid">
            <Row href={buildHref(f, { brand: null })} selected={!brand}>{t.filters.anyBrand}</Row>
            {brands.map((b) => <Row key={b.slug} href={buildHref(f, { brand: b.slug })} selected={f.brand === b.slug}>{b.name}</Row>)}
          </div>
        </Section>
        <Section title={t.filters.price}>
          <Row href={buildHref(f, { min: null, max: null })} selected={!hasPrice}>{t.filters.any}</Row>
          {PRICE_PRESETS.map((p) => (
            <Row key={`${p.min ?? 0}-${p.max ?? "up"}`} href={buildHref(f, { min: p.min ?? null, max: p.max ?? null })} selected={f.min === p.min && f.max === p.max}>
              {priceLabel(p.min, p.max)}
            </Row>
          ))}
          <form method="get" action="/phones" className="mt-2 grid gap-2 px-2">
            {hidden(["min", "max"])}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label" htmlFor="side-min">{t.filters.priceMin}</label>
                <input id="side-min" name="min" type="number" inputMode="numeric" min={0} step={500} className="field" defaultValue={f.min ?? ""} />
              </div>
              <div>
                <label className="label" htmlFor="side-max">{t.filters.priceMax}</label>
                <input id="side-max" name="max" type="number" inputMode="numeric" min={0} step={500} className="field" defaultValue={f.max ?? ""} />
              </div>
            </div>
            <button type="submit" className="btn-ghost">{t.filters.apply}</button>
          </form>
        </Section>
        <Section title={t.filters.storage}>
          <Row href={buildHref(f, { storage: null })} selected={!f.storage}>{t.filters.anyStorage}</Row>
          {STORAGE_OPTIONS.map((x) => <Row key={x} href={buildHref(f, { storage: x })} selected={f.storage === x}>{fmt(t.filters.storageOption, { n: x })}</Row>)}
        </Section>
        <Section title={t.filters.ram}>
          <Row href={buildHref(f, { ram: null })} selected={!f.ram}>{t.filters.any}</Row>
          {RAM_OPTIONS.map((x) => <Row key={x} href={buildHref(f, { ram: x })} selected={f.ram === x}>{fmt(t.filters.ramOption, { n: x })}</Row>)}
        </Section>
        <Section title={t.filters.condition}>
          <Row href={buildHref(f, { condition: null })} selected={!f.condition}>{t.filters.anyCondition}</Row>
          {CONDITION_OPTIONS.map((x) => <Row key={x} href={buildHref(f, { condition: x })} selected={f.condition === x}>{fmt(t.filters.conditionMin, { n: x })}</Row>)}
        </Section>
        <Section title="PTA">
          <Row href={buildHref(f, { pta: null })} selected={!f.pta}>{t.filters.anyPta}</Row>
          {PTA_VALUES.map((x) => <Row key={x} href={buildHref(f, { pta: x })} selected={f.pta === x}>{t.pta[x]}</Row>)}
        </Section>
        <Section title={t.details.lock}>
          <Row href={buildHref(f, { lock: null })} selected={!f.lock}>{t.details.anyLock}</Row>
          {LOCKS.map((x) => <Row key={x} href={buildHref(f, { lock: x })} selected={f.lock === x}>{t.details.locks[x]}</Row>)}
        </Section>
        <Section title={t.details.origin}>
          <Row href={buildHref(f, { origin: null })} selected={!f.origin}>{t.details.anyOrigin}</Row>
          {ORIGINS.map((x) => <Row key={x} href={buildHref(f, { origin: x })} selected={f.origin === x}>{t.details.origins[x]}</Row>)}
        </Section>
        <Section title={t.filters.sort}>
          {SORT_VALUES.map((x) => <Row key={x} href={buildHref(f, { sort: x })} selected={f.sort === x}>{t.sort[x]}</Row>)}
        </Section>
      </nav>
    );
  }

  return (
    <section aria-label={t.browse.filters} className="mb-6">
      {cities.length > 1 && (
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="m-0 min-h-12 content-center text-sm text-muted">
            {t.location.showing} <strong className="text-ink">{city?.name ?? t.location.allCities}</strong>
          </p>
          {located.length > 0 && <NearMe cities={located} current={f.city} />}
        </div>
      )}
      <form action="/phones" method="get" role="search" className="mb-3 flex gap-2">
        {keep.map(([k, v]) => v !== undefined && <input key={k} type="hidden" name={k} value={String(v)} />)}
        <label htmlFor="phone-search" className="sr-only">{t.browse.searchLabel}</label>
        <input id="phone-search" type="search" name="q" defaultValue={f.q ?? ""} maxLength={40} placeholder={t.browse.searchPlaceholder} className="field min-w-0 flex-1" />
        <SearchButton label={t.browse.searchButton} />
      </form>
      {/* Dropdown buttons: one scrolling line on phones, wrapping on bigger screens */}
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 lg:hidden">
        {/* The city dropdown appears by itself once more than one city is switched on in admin */}
        {cities.length > 1 && (
          <Dropdown label={t.browse.city} shown={city?.name} active={Boolean(city)}>
            <Option href={buildHref(f, { city: "all" })} selected={!city}>{t.filters.all}</Option>
            {cities.map((c) => (
              <Option key={c.slug} href={buildHref(f, { city: c.slug })} selected={f.city === c.slug}>{c.name}</Option>
            ))}
          </Dropdown>
        )}

        <Dropdown label={t.filters.brand} shown={brand?.name} active={Boolean(brand)}>
          <Option href={buildHref(f, { brand: null })} selected={!brand}>{t.filters.anyBrand}</Option>
          {brands.map((b) => (
            <Option key={b.slug} href={buildHref(f, { brand: b.slug })} selected={f.brand === b.slug}>{b.name}</Option>
          ))}
        </Dropdown>

        <Dropdown label={t.filters.price} shown={hasPrice ? priceLabel(f.min, f.max) : undefined} active={hasPrice}>
          <Option href={buildHref(f, { min: null, max: null })} selected={!hasPrice}>{t.filters.any}</Option>
          {PRICE_PRESETS.map((p) => (
            <Option
              key={`${p.min ?? 0}-${p.max ?? "up"}`}
              href={buildHref(f, { min: p.min ?? null, max: p.max ?? null })}
              selected={f.min === p.min && f.max === p.max}
            >
              {priceLabel(p.min, p.max)}
            </Option>
          ))}
          {/* Own price range. A plain form: works without JavaScript. */}
          <form method="get" action="/phones" className="grid gap-3 border-t border-line p-4">
            <p className="m-0 text-sm font-bold">{t.filters.customRange}</p>
            {f.city && <input type="hidden" name="city" value={f.city} />}
            {f.brand && <input type="hidden" name="brand" value={f.brand} />}
            {f.storage && <input type="hidden" name="storage" value={f.storage} />}
            {f.ram && <input type="hidden" name="ram" value={f.ram} />}
            {f.condition && <input type="hidden" name="condition" value={f.condition} />}
            {f.pta && <input type="hidden" name="pta" value={f.pta} />}
            {f.lock && <input type="hidden" name="lock" value={f.lock} />}
            {f.origin && <input type="hidden" name="origin" value={f.origin} />}
            {f.sort !== "newest" && <input type="hidden" name="sort" value={f.sort} />}
            <div>
              <label className="label" htmlFor="min">{t.filters.priceMin}</label>
              <input id="min" name="min" type="number" inputMode="numeric" min={0} step={500} className="field" defaultValue={f.min ?? ""} />
            </div>
            <div>
              <label className="label" htmlFor="max">{t.filters.priceMax}</label>
              <input id="max" name="max" type="number" inputMode="numeric" min={0} step={500} className="field" defaultValue={f.max ?? ""} />
            </div>
            <button type="submit" className="btn">{t.filters.apply}</button>
          </form>
        </Dropdown>

        <Dropdown label={t.filters.storage} shown={f.storage ? fmt(t.filters.storageOption, { n: f.storage }) : undefined} active={Boolean(f.storage)}>
          <Option href={buildHref(f, { storage: null })} selected={!f.storage}>{t.filters.anyStorage}</Option>
          {STORAGE_OPTIONS.map((s) => (
            <Option key={s} href={buildHref(f, { storage: s })} selected={f.storage === s}>{fmt(t.filters.storageOption, { n: s })}</Option>
          ))}
        </Dropdown>

        <Dropdown label={t.filters.ram} shown={f.ram ? fmt(t.filters.storageOption, { n: f.ram }) : undefined} active={Boolean(f.ram)}>
          <Option href={buildHref(f, { ram: null })} selected={!f.ram}>{t.filters.any}</Option>
          {RAM_OPTIONS.map((r) => (
            <Option key={r} href={buildHref(f, { ram: r })} selected={f.ram === r}>{fmt(t.filters.ramOption, { n: r })}</Option>
          ))}
        </Dropdown>

        <Dropdown label={t.filters.condition} shown={f.condition ? fmt(t.filters.conditionPill, { n: f.condition }) : undefined} active={Boolean(f.condition)}>
          <Option href={buildHref(f, { condition: null })} selected={!f.condition}>{t.filters.anyCondition}</Option>
          {CONDITION_OPTIONS.map((c) => (
            <Option key={c} href={buildHref(f, { condition: c })} selected={f.condition === c}>{fmt(t.filters.conditionMin, { n: c })}</Option>
          ))}
        </Dropdown>

        <Dropdown label="PTA" shown={f.pta ? t.pta[f.pta] : undefined} active={Boolean(f.pta)}>
          <Option href={buildHref(f, { pta: null })} selected={!f.pta}>{t.filters.anyPta}</Option>
          {PTA_VALUES.map((p) => (
            <Option key={p} href={buildHref(f, { pta: p })} selected={f.pta === p}>{t.pta[p]}</Option>
          ))}
        </Dropdown>
        <Dropdown label={t.details.lock} shown={f.lock ? t.details.locks[f.lock] : undefined} active={Boolean(f.lock)}>
          <Option href={buildHref(f, { lock: null })} selected={!f.lock}>{t.details.anyLock}</Option>
          {LOCKS.map((k) => (
            <Option key={k} href={buildHref(f, { lock: k })} selected={f.lock === k}>{t.details.locks[k]}</Option>
          ))}
        </Dropdown>

        <Dropdown label={t.details.origin} shown={f.origin ? t.details.origins[f.origin] : undefined} active={Boolean(f.origin)}>
          <Option href={buildHref(f, { origin: null })} selected={!f.origin}>{t.details.anyOrigin}</Option>
          {ORIGINS.map((k) => (
            <Option key={k} href={buildHref(f, { origin: k })} selected={f.origin === k}>{t.details.origins[k]}</Option>
          ))}
        </Dropdown>

        <Dropdown label={t.filters.sort} shown={t.sort[f.sort]} active={f.sort !== "newest"}>
          {SORT_VALUES.map((s) => (
            <Option key={s} href={buildHref(f, { sort: s })} selected={f.sort === s}>{t.sort[s]}</Option>
          ))}
        </Dropdown>
      </div>

      {active.length > 0 && (
        <div
          className="no-scrollbar -mx-5 mt-3 flex items-center gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0"
          role="group"
          aria-label={t.filters.active}
        >
          {active.map((a) => (
            <Pill key={a.key} href={a.href} selected removable label={fmt(t.filters.remove, { name: a.label })}>
              {a.label}
            </Pill>
          ))}
          <Link
            href={city ? "/phones?city=all" : "/phones"}
            className="inline-flex min-h-12 shrink-0 items-center whitespace-nowrap px-2 text-sm font-semibold text-link underline"
          >
            {t.filters.clearAll}
          </Link>
        </div>
      )}
    </section>
  );
}
