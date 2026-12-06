"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

declare global {
  interface Window {
    __pcInApp?: boolean;
  }
}

// Remembers that the visitor has moved between pages of this site, so the back arrow can
// go "back" like an app (keeping the list, filters and scroll) instead of jumping to a fixed page.
export default function NavTracker() {
  const path = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.__pcInApp = true;
  }, [path]);
  return null;
}
