"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { distanceKm } from "@/lib/pk-cities";
import { fmt, t } from "@/lib/strings";

type C = { slug: string; name: string; lat: number; lng: number };

// "Near me": asks the phone for its location (only when tapped, and the browser asks permission),
// finds the closest city that is switched on, and shows that city's phones.
// The location itself is never sent to PhoneChowk. It is only used here in the browser.
export default function NearMe({ cities }: { cities: C[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  function go() {
    if (!navigator.geolocation) return setMsg(t.location.unsupported);
    setBusy(true);
    setMsg(t.location.finding);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const me: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        const nearest = cities
          .map((c) => ({ c, km: distanceKm(me, [c.lat, c.lng]) }))
          .sort((a, b) => a.km - b.km)[0];
        setBusy(false);
        if (!nearest) return setMsg(t.location.none);
        const km = Math.round(nearest.km);
        setMsg(fmt(km > 100 ? t.location.farAway : t.location.found, { city: nearest.c.name, km }));
        const params = new URLSearchParams(window.location.search);
        params.set("city", nearest.c.slug);
        router.push(`/phones?${params.toString()}`);
      },
      () => {
        setBusy(false);
        setMsg(t.location.blocked);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  }

  return (
    <div>
      <button type="button" onClick={go} disabled={busy} className="btn-ghost !min-h-12 !px-4 !text-sm">
        <span aria-hidden="true" className="mr-2">&#9906;</span>
        {t.location.nearMe}
      </button>
      {msg && <p role="status" className="m-0 mt-2 text-sm text-muted">{msg}</p>}
    </div>
  );
}
