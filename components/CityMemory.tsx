"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Remembers the visitor's city on this device (in the browser only, no account needed).
// - A city in the address is saved.
// - No city in the address, but one was saved before: it is applied.
// "all" means the visitor chose to see every city.
export default function CityMemory({ current, valid }: { current?: string; valid: string[] }) {
  const router = useRouter();
  useEffect(() => {
    try {
      if (current) {
        if (current === "all" || current.split(",").every((s) => valid.includes(s))) localStorage.setItem("pc-city", current);
        return;
      }
      const saved = localStorage.getItem("pc-city");
      if (saved && saved !== "all" && saved.split(",").every((s) => valid.includes(s))) {
        const params = new URLSearchParams(window.location.search);
        params.set("city", saved);
        router.replace(`/phones?${params.toString()}`);
      }
    } catch {
      // Private mode or blocked storage: the page simply works without remembering.
    }
  }, [current, valid, router]);
  return null;
}
