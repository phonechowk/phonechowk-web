"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Pill from "./Pill";
import { distanceKm } from "@/lib/pk-cities";
import { fmt, t } from "@/lib/strings";

type C = { slug: string; name: string; lat: number; lng: number };
type Near = { slug: string; name: string; km: number };

// How far counts as "near", and how many areas we list. Change here.
export const NEAR_KM = 40;
const MAX_NEAR = 4;
const KEY = "pc-nearby";

// "Near me": asks the phone for its location (only when tapped, and the browser asks permission).
// - Two or more cities within NEAR_KM: shows all of them together and a second row to pick one.
// - One city in range, or none: shows the closest city.
// The location itself is never sent to PhoneChowk. Only city names and distances are kept (this tab only).
export default function NearMe({ cities, current }: { cities: C[]; current?: string }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [near, setNear] = useState<Near[]>([]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(KEY);
      const list = raw ? (JSON.parse(raw) as Near[]) : [];
      // Only keep cities that are still switched on.
      setNear(list.filter((n) => cities.some((c) => c.slug === n.slug)));
    } catch {
      setNear([]);
    }
  }, [cities]);

  function hrefFor(city: string) {
    const params = new URLSearchParams(sp.toString());
    params.set("city", city);
    return `/phones?${params.toString()}`;
  }

  function go() {
    if (!navigator.geolocation) return setMsg(t.location.unsupported);
    setBusy(true);
    setMsg(t.location.finding);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const me: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        const sorted = cities
          .map((c) => ({ slug: c.slug, name: c.name, km: distanceKm(me, [c.lat, c.lng]) }))
          .sort((a, b) => a.km - b.km);
        setBusy(false);
        if (sorted.length === 0) return setMsg(t.location.none);
        const within = sorted.filter((c) => c.km <= NEAR_KM).slice(0, MAX_NEAR);
        if (within.length >= 2) {
          const list = within.map((c) => ({ ...c, km: Math.round(c.km) }));
          try { sessionStorage.setItem(KEY, JSON.stringify(list)); } catch { /* works without it */ }
          setNear(list);
          setMsg(fmt(t.location.nearbyFound, { n: list.length, km: NEAR_KM }));
          router.push(hrefFor(list.map((c) => c.slug).join(",")));
          return;
        }
        try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
        setNear([]);
        const nearest = sorted[0];
        const km = Math.round(nearest.km);
        setMsg(fmt(km > 100 ? t.location.farAway : t.location.found, { city: nearest.name, km }));
        router.push(hrefFor(nearest.slug));
      },
      () => {
        setBusy(false);
        setMsg(t.location.blocked);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  }

  const allValue = near.map((n) => n.slug).join(",");

  return (
    <div className="min-w-0 max-w-full">
      <button type="button" onClick={go} disabled={busy} className="btn-ghost !min-h-12 !px-4 !text-sm">
        <span aria-hidden="true" className="mr-2">&#9906;</span>
        {t.location.nearMe}
      </button>
      {msg && <p role="status" className="m-0 mt-2 text-sm text-muted">{msg}</p>}
      {near.length >= 2 && (
        <nav aria-label={t.location.nearbyTitle} className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          <Pill href={hrefFor(allValue)} selected={current === allValue}>{t.location.allNearby}</Pill>
          {near.map((n) => (
            <Pill key={n.slug} href={hrefFor(n.slug)} selected={current === n.slug}>
              {n.name} <span className="font-normal opacity-70">{n.km} km</span>
            </Pill>
          ))}
        </nav>
      )}
    </div>
  );
}
