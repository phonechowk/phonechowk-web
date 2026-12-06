"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

// Saved phones live only in this browser (no account, nothing is sent to us).
const KEY = "pc-saved";
const MAX = 100;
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
  const toggle = useCallback((id: string) => write(ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids]), [ids]);
  const remove = useCallback((gone: string[]) => write(ids.filter((x) => !gone.includes(x))), [ids]);
  return { ids, has: (id: string) => ids.includes(id), toggle, remove };
}
