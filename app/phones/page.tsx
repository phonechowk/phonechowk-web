import type { Metadata } from "next";
import FilterBar from "@/components/FilterBar";
import ListingCard from "@/components/ListingCard";
import { parseFilters } from "@/lib/filters";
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
  const city = cities.find((c) => c.slug === filters.city);
  const { rows, failed } = await getListings(filters, city?.id);

  // "Used phones in Thatta" when there is one city or one is chosen, otherwise "Used phones".
  const cityName = city?.name ?? (cities.length === 1 ? cities[0].name : null);
  const heading = cityName ? fmt(t.browse.headingIn, { city: cityName }) : t.browse.headingAll;

  return (
    <div className="mx-auto max-w-[60rem] px-5 py-8">
      {!hasSupabase && (
        <p role="note" className="mb-5 rounded-xl border border-dashed border-brand bg-soft px-4 py-3 font-semibold">
          {t.browse.demo}
        </p>
      )}

      <h1 className="m-0 text-3xl font-extrabold tracking-tight sm:text-4xl">{heading}</h1>
      <p className="mb-6 mt-2 max-w-xl text-muted">{t.browse.sub}</p>

      <FilterBar brands={brands} cities={cities} f={filters} />

      {failed ? (
        <p role="alert" className="rounded-xl border border-line bg-surface p-4">{t.browse.loadError}</p>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-6 text-center">
          <p className="m-0 text-lg font-bold">{t.browse.empty}</p>
          <p className="mb-4 mt-1 text-muted">{t.browse.emptyHint}</p>
          <a href="/phones" className="btn">{t.browse.reset}</a>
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
  );
}
