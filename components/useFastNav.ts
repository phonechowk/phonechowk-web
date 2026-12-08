"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore, useTransition } from "react";

// Instant feedback for links that load a new page of results (tabs, filters).
// The server needs a moment to answer. Until it does, the tapped link looks selected at once
// and the old selection is switched off, so the screen answers the tap in the same instant.
const pendingByGroup = new Map<string, string | null>();
const listeners = new Set<() => void>();
function setPending(group: string, href: string | null) {
  pendingByGroup.set(group, href);
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

export function useFastNav(href: string, selected: boolean, group = "all") {
  const router = useRouter();
  const [isPending, start] = useTransition();
  const pendingHref = useSyncExternalStore(subscribe, () => pendingByGroup.get(group) ?? null, () => null);
  useEffect(() => {
    if (!isPending && pendingByGroup.get(group) === href) setPending(group, null);
  }, [isPending, group, href]);

  const active = pendingHref ? pendingHref === href : selected;
  const loading = pendingHref === href;
  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // new tab etc. work normally
    e.preventDefault();
    if (isPending) return;
    setPending(group, href);
    start(() => router.push(href, { scroll: false }));
  };
  return { active, loading, onClick };
}
