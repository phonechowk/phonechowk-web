"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useFastNav } from "./useFastNav";
import Spin from "./Spin";

// One choice inside a dropdown. A normal link, so it works without JavaScript.
export default function Option({
  href,
  selected = false,
  children,
}: {
  href: string;
  selected?: boolean;
  children: ReactNode;
}) {
  const { active, loading, onClick } = useFastNav(href, selected, "opt");
  return (
    <Link
      href={href}
      prefetch={false}
      scroll={false}
      onClick={onClick}
      aria-current={active ? "true" : undefined}
      aria-busy={loading || undefined}
      className={`flex min-h-12 items-center justify-between gap-3 px-4 text-sm font-semibold text-ink no-underline hover:bg-soft ${
        active ? "bg-soft" : ""
      }`}
    >
      <span>{children}</span>
      {loading ? <Spin /> : active && <span aria-hidden="true">&#10003;</span>}
    </Link>
  );
}
