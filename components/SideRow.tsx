"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useFastNav } from "./useFastNav";
import Spin from "./Spin";

// One choice in the desktop filter list on the left of the phones page.
export default function SideRow({ href, selected, group, children }: { href: string; selected: boolean; group: string; children: ReactNode }) {
  const { active, loading, onClick } = useFastNav(href, selected, group);
  return (
    <Link
      href={href}
      prefetch={false}
      scroll={false}
      onClick={onClick}
      aria-current={active ? "true" : undefined}
      aria-busy={loading || undefined}
      className={`flex min-h-10 items-center gap-3 rounded-lg px-2 text-sm no-underline hover:bg-soft ${active ? "bg-soft font-bold text-ink" : "text-ink"}`}
    >
      <span aria-hidden="true" className={`h-4 w-4 shrink-0 rounded-full border-2 ${active ? "border-brand bg-brand" : "border-line"}`} />
      <span className="flex-1">{children}</span>
      {loading && <Spin />}
    </Link>
  );
}
