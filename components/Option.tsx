import Link from "next/link";
import type { ReactNode } from "react";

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
  return (
    <Link
      href={href}
      prefetch={false}
      scroll={false}
      aria-current={selected ? "true" : undefined}
      className={`flex min-h-12 items-center justify-between gap-3 px-4 text-sm font-semibold text-ink no-underline hover:bg-soft ${
        selected ? "bg-soft" : ""
      }`}
    >
      <span>{children}</span>
      {selected && <span aria-hidden="true">&#10003;</span>}
    </Link>
  );
}
