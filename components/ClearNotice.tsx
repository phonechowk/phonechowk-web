"use client";

import { useEffect } from "react";

// The "Saved." and error messages travel in the web address (?ok=... or ?err=...).
// Once the page has shown the message, remove it from the address, so a refresh
// or a back tap does not show the same message again.
export default function ClearNotice() {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("ok") && !url.searchParams.has("err")) return;
    url.searchParams.delete("ok");
    url.searchParams.delete("err");
    window.history.replaceState(window.history.state, "", url.pathname + (url.search || "") + url.hash);
  }, []);
  return null;
}
