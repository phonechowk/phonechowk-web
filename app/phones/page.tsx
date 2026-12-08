import type { Metadata } from "next";
import CityMemory from "@/components/CityMemory";
import InstallApp from "@/components/InstallApp";
import RequestPhone from "@/components/RequestPhone";
import FilterBar from "@/components/FilterBar";
import ListingCard from "@/components/ListingCard";
import { parseFilters } from "@/lib/filters";
import { citySlugs, hasActiveFilters } from "@/lib/filters";
import { getBrands, getCities, getListings, hasSupabase } from "@/lib/listings";
import { fmt, t } from "@/lib/strings";

export const metadata: Metadata = {
  title: t.browse.headingAll,
  description: t.browse.sub,
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function PhonesPage({ searchParams }: { searchParams: SearchParams }) {
  const filters = parseFilters(await searchParams);
  const [brands, cities] = await Promise.all([getBrands(), getCities()]);

  // A city in the address that is not switched on is simply ignored.
  const picked = cities.filter((c) => citySlugs(filters.city).includes(c.slug));
  const city = picked.length > 0 ? { name: picked.map((c) => c.name).join(", ") } : undefined;
  const { rows, failed } = await getListings(filters, picked.length > 0 ? picked.map((c) => c.id) : undefined);

  // "Used phones in Makli" once a city is chosen, otherwise just "Used phones".
  const heading = city ? fmt(t.browse.headingIn, { city: city.name }) : t.browse.headingAll;

  return (
    <div className="mx-auto max-w-[72rem] px-5 py-8">
      {!hasSupabase && (
        <p role="note" className="mb-5 rounded-xl border border-dashed border-brand bg-soft px-4 py-3 font-semibold">
          {t.browse.demo}
        </p>
      )}

      <CityMemory current={filters.city} valid={cities.map((c) => c.slug)} />
      <h1 className="m-0 text-3xl font-extrabold tracking-tight sm:text-4xl">{heading}</h1>
      <p className="mb-6 mt-2 max-w-xl text-muted">{t.browse.sub}</p>

      <InstallApp variant="banner" />

      <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-8">
      <aside className="slim-scroll hidden lg:sticky lg:top-4 lg:block lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto">
        <FilterBar part="side" brands={brands} cities={cities} f={filters} />
      </aside>
      <div className="min-w-0">
      <FilterBar brands={brands} cities={cities} f={filters} />

      {failed ? (
        <p role="alert" className="rounded-xl border border-line bg-surface p-4">{t.browse.loadError}</p>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-6 text-center">
          <p className="m-0 text-lg font-bold">
            {city && !hasActiveFilters({ ...filters, city: undefined }) ? fmt(t.location.emptyCity, { city: city.name }) : t.browse.empty}
          </p>
          <p className="mb-4 mt-1 text-muted">
            {city && !hasActiveFilters({ ...filters, city: undefined }) ? t.location.emptyCityHint : t.browse.emptyHint}
          </p>
          <a href={city ? "/phones?city=all" : "/phones"} className="btn">{city ? t.location.seeAll : t.browse.reset}</a>
          <div className="mx-auto mt-6 max-w-sm border-t border-line pt-5">
            <p className="m-0 font-bold">{t.request.emptyTitle}</p>
            <p className="mb-3 mt-1 text-sm text-muted">{t.request.emptyText}</p>
            <RequestPhone variant="card" defaultModel={filters.q ?? ""} />
          </div>
        </div>
      ) : (
        <>
          <p className="mb-3 text-sm font-semibold text-muted" role="status">
            {rows.length === 1 ? t.browse.resultsOne : fmt(t.browse.results, { n: rows.length })}
          </p>
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(240px,1fr))]">
            {rows.map((l) => (
              <ListingCard key={l.id} l={l} />
            ))}
          </div>
        </>
      )}
      </div>
      </div>
    </div>
  );
}
