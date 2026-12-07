"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ListingCard from "./ListingCard";
import { useSaved } from "./useSaved";
import { formatPkr } from "@/lib/format";
import { fmt, t } from "@/lib/strings";
import type { Listing } from "@/lib/types";

type State = { status: "loading" } | { status: "error" } | { status: "ok"; rows: Listing[]; gone: number };

// The buyer's saved phones. The list is read from this browser, then the phones are loaded fresh
// (so prices and "sold" are always up to date). Phones that were sold or removed drop off the list.
export default function SavedList() {
  const { ids, prices, remove, setMissingPrices } = useSaved();
  const key = ids.join(",");
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    if (!key) {
      setState({ status: "ok", rows: [], gone: 0 });
      return;
    }
    let cancelled = false;
    fetch(`/api/saved?ids=${key}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad"))))
      .then((d: { rows: Listing[]; missing: string[]; failed: boolean }) => {
        if (cancelled) return;
        if (d.failed) return setState({ status: "error" });
        setState({ status: "ok", rows: d.rows, gone: d.missing.length });
        setMissingPrices(Object.fromEntries(d.rows.map((r) => [r.id, r.pricePkr])));
        if (d.missing.length) remove(d.missing);
      })
      .catch(() => !cancelled && setState({ status: "error" }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (state.status === "loading") return <p className="text-muted">{t.saved.loading}</p>;
  if (state.status === "error") return <p role="alert" className="rounded-xl border border-line bg-surface p-4">{t.saved.error}</p>;
  return (
    <>
      {state.gone > 0 && <p role="status" className="mb-4 rounded-xl border border-line bg-surface p-4">{fmt(t.saved.gone, { n: state.gone })}</p>}
      {state.rows.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-6">
          <p className="m-0 text-lg font-bold">{t.saved.empty}</p>
          <p className="mb-4 mt-1 text-muted">{t.saved.emptyHint}</p>
          <Link href="/phones" className="btn">{t.nav.browse}</Link>
        </div>
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {state.rows.map((l) => (
            <li key={l.id} className="min-w-0">
              {(() => {
                const was = prices[l.id];
                const drop = l.status !== "sold" && was !== undefined && l.pricePkr < was ? was - l.pricePkr : 0;
                return drop > 0 ? (
                  <p className="m-0 mb-2 rounded-xl bg-brand px-3 py-2 text-sm font-bold text-[#14181F]">
                    &#9660; {fmt(t.saved.dropped, { amount: formatPkr(drop), was: formatPkr(was) })}
                  </p>
                ) : null;
              })()}
              <ListingCard l={l} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
