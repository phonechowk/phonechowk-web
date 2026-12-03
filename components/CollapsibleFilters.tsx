"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// Filters start closed on phones (so listings show first) and open on larger screens.
// They also stay open when filters are already applied. Without JavaScript the
// panel simply stays closed, and the summary still opens it.
export default function CollapsibleFilters({
  title,
  activeFilters,
  children,
}: {
  title: string;
  activeFilters: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  // Only the first page load decides if the panel starts open. After that it stays
  // exactly as the visitor left it (so removing the last filter does not close it).
  const [startOpen] = useState(activeFilters);

  useEffect(() => {
    if (ref.current && window.matchMedia("(min-width: 768px)").matches) {
      ref.current.open = true;
    }
  }, []);

  return (
    <details ref={ref} open={startOpen} className="mb-6 rounded-2xl border border-line bg-surface p-4">
      <summary className="flex min-h-12 cursor-pointer items-center justify-between text-base font-bold">
        {title}
        <span aria-hidden="true">&#9662;</span>
      </summary>
      {children}
    </details>
  );
}
