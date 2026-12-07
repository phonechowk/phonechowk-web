"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

// Saved phones live only in this browser (no account, nothing is sent to us).
const KEY = "pc-saved";
const PRICE_KEY = "pc-saved-prices"; // the price each phone had when it was saved (to show price drops)
const MAX = 100;
let memPrices: string | null = null;
let mem: string | null = null; // used when the browser blocks storage (private mode)
const listeners = new Set<() => void>();

function read(): string {
  try {
    return localStorage.getItem(KEY) ?? mem ?? "[]";
  } catch {
    return mem ?? "[]";
  }
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
function readPrices(): string {
  try {
    return localStorage.getItem(PRICE_KEY) ?? memPrices ?? "{}";
  } catch {
    return memPrices ?? "{}";
  }
}
function writePrices(map: Record<string, number>) {
  memPrices = JSON.stringify(map);
  try {
    localStorage.setItem(PRICE_KEY, memPrices);
  } catch {
    /* storage blocked */
  }
  listeners.forEach((l) => l());
}

function write(ids: string[]) {
  mem = JSON.stringify(ids.slice(0, MAX));
  try {
    localStorage.setItem(KEY, mem);
  } catch {
    /* storage blocked: the list lasts until the page is closed */
  }
  listeners.forEach((l) => l());
}

export function useSaved() {
  const raw = useSyncExternalStore(subscribe, read, () => "[]");
  const ids = useMemo<string[]>(() => {
    try {
      const a = JSON.parse(raw);
      return Array.isArray(a) ? a.filter((x): x is string => typeof x === "string") : [];
    } catch {
      return [];
    }
  }, [raw]);
  const rawPrices = useSyncExternalStore(subscribe, readPrices, () => "{}");
  const prices = useMemo<Record<string, number>>(() => {
    try {
      const o = JSON.parse(rawPrices);
      const out: Record<string, number> = {};
      if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
      return out;
    } catch {
      return {};
    }
  }, [rawPrices]);

  // Saving remembers today's price; un-saving forgets it.
  const toggle = useCallback(
    (id: string, price?: number) => {
      const on = ids.includes(id);
      const next = { ...prices };
      if (on) delete next[id];
      else if (typeof price === "number") next[id] = price;
      writePrices(next);
      write(on ? ids.filter((x) => x !== id) : [id, ...ids]);
    },
    [ids, prices],
  );
  const remove = useCallback(
    (gone: string[]) => {
      const next = { ...prices };
      gone.forEach((g) => delete next[g]);
      writePrices(next);
      write(ids.filter((x) => !gone.includes(x)));
    },
    [ids, prices],
  );
  // Phones saved before price tracking existed get today's price as their starting point.
  const setMissingPrices = useCallback(
    (current: Record<string, number>) => {
      const next = { ...prices };
      let changed = false;
      for (const [id, p] of Object.entries(current)) {
        if (ids.includes(id) && next[id] === undefined) {
          next[id] = p;
          changed = true;
        }
      }
      if (changed) writePrices(next);
    },
    [ids, prices],
  );
  return { ids, prices, has: (id: string) => ids.includes(id), toggle, remove, setMissingPrices };
}
