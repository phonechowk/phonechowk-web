"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";

// A themed dropdown. It uses the browser's <details> element (so it is accessible and light),
// styled with the PhoneChowk colours instead of the grey system menu.
// On phones the choices open as a bottom sheet; on bigger screens as a small menu under the button.
export default function Dropdown({
  label,
  shown,
  active,
  children,
}: {
  label: string; // e.g. "Brand"
  shown?: string; // the chosen value, e.g. "Apple"
  active: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();
  const search = useSearchParams().toString();

  // Close after a choice (the address changed).
  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [pathname, search]);

  // Close on a tap outside, or on the Escape key.
  useEffect(() => {
    const el = ref.current;
    function outside(e: PointerEvent) {
      if (el?.open && !el.contains(e.target as Node)) el.open = false;
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape" && el?.open) {
        el.open = false;
        el.querySelector("summary")?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  return (
    <details ref={ref} className="group shrink-0 sm:relative">
      <summary
        className={`flex min-h-12 cursor-pointer list-none items-center gap-2 whitespace-nowrap rounded-full border-2 px-4 text-sm font-semibold [&::-webkit-details-marker]:hidden ${
          active ? "border-brand bg-soft" : "border-line bg-bg"
        }`}
      >
        {active && shown ? `${label}: ${shown}` : label}
        <span aria-hidden="true" className="text-xs">
          &#9662;
        </span>
      </summary>

      {/* Dim background behind the bottom sheet (phones only). It must sit BEHIND the sheet (z-30 vs z-40). */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-30 bg-black/50 sm:hidden"
        onClick={() => {
          if (ref.current) ref.current.open = false;
        }}
      />
      <div className="fixed inset-x-0 bottom-0 z-40 max-sm:rounded-t-2xl border border-line bg-surface shadow-2xl sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:top-full sm:mt-2 sm:w-72 sm:rounded-2xl">
        <p className="m-0 border-b border-line px-4 py-3 text-sm font-bold sm:hidden">{label}</p>
        <div className="max-h-[60vh] overflow-y-auto py-1">{children}</div>
      </div>
    </details>
  );
}
