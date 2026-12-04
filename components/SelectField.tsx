"use client";

import { useEffect, useRef, useState } from "react";

// A themed replacement for the grey browser <select>, for use inside forms.
// It keeps the chosen value in a hidden input, so the form posts it like a normal field.
// On phones the choices open as a bottom sheet; on bigger screens as a menu under the field.
export default function SelectField({
  name,
  label,
  options,
  defaultValue,
}: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
}) {
  const [value, setValue] = useState(defaultValue ?? options[0]?.value ?? "");
  const ref = useRef<HTMLDetailsElement>(null);
  const current = options.find((o) => o.value === value);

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

  function close() {
    if (ref.current) ref.current.open = false;
  }

  return (
    <div>
      <span className="label">{label}</span>
      <input type="hidden" name={name} value={value} />
      <details ref={ref} className="group sm:relative">
        <summary
          aria-label={`${label}: ${current?.label ?? ""}`}
          className="flex min-h-12 w-full cursor-pointer list-none items-center justify-between gap-2 rounded-[10px] border-[1.5px] border-line bg-bg px-3 text-base [&::-webkit-details-marker]:hidden"
        >
          <span className="truncate">{current?.label ?? "Choose"}</span>
          <span aria-hidden="true" className="text-xs">&#9662;</span>
        </summary>

        {/* Dim background: a sibling BEHIND the sheet (z-30 vs z-40), so it never covers the sheet */}
        <div aria-hidden="true" className="fixed inset-0 z-30 bg-black/50 sm:hidden" onClick={close} />
        <div className="fixed inset-x-0 bottom-0 z-40 border border-line bg-surface shadow-2xl max-sm:rounded-t-2xl sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:top-full sm:mt-2 sm:w-full sm:min-w-56 sm:rounded-2xl">
          <p className="m-0 border-b border-line px-4 py-3 text-sm font-bold sm:hidden">{label}</p>
          <div className="max-h-[60vh] overflow-y-auto py-1" role="listbox" aria-label={label}>
            {options.map((o) => (
              <button
                key={o.value}
                type="button"
                role="option"
                aria-selected={o.value === value}
                onClick={() => {
                  setValue(o.value);
                  close();
                }}
                className={`flex min-h-12 w-full items-center justify-between gap-3 px-4 text-left text-sm font-semibold text-ink hover:bg-soft ${
                  o.value === value ? "bg-soft" : ""
                }`}
              >
                <span>{o.label}</span>
                {o.value === value && <span aria-hidden="true">&#10003;</span>}
              </button>
            ))}
          </div>
        </div>
      </details>
    </div>
  );
}
