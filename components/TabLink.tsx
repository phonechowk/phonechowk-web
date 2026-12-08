"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useFastNav } from "./useFastNav";
import Spin from "./Spin";

// A tab or pill that switches a list. Looks selected the moment it is tapped.
export default function TabLink({
  href,
  selected,
  className = "",
  children,
}: {
  href: string;
  selected: boolean;
  className?: string;
  children: ReactNode;
}) {
  const { active, loading, onClick } = useFastNav(href, selected, "tabs");
  return (
    <Link
      href={href}
      prefetch={false}
      scroll={false}
      onClick={onClick}
      aria-current={active ? "true" : undefined}
      aria-busy={loading || undefined}
      className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border-2 px-4 text-sm font-semibold no-underline ${className} ${active ? "border-brand bg-soft" : "border-line"}`}
    >
      {children}
      {loading && <Spin />}
    </Link>
  );
}
