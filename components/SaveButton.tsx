"use client";

import { useSaved } from "./useSaved";
import { t } from "@/lib/strings";

// The bookmark. "overlay" sits on a phone photo (cards); "bordered" matches the share button (phone page).
export default function SaveButton({ id, name, price, variant = "overlay" }: { id: string; name: string; price?: number; variant?: "overlay" | "bordered" }) {
  const { has, toggle } = useSaved();
  const on = has(id);
  const label = `${on ? t.saved.unsave : t.saved.save}: ${name}`;
  const icon = (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z" />
    </svg>
  );
  if (variant === "bordered") {
    return (
      <button
        type="button"
        aria-pressed={on}
        aria-label={label}
        title={label}
        onClick={() => toggle(id, price)}
        className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-line text-ink hover:bg-surface"
      >
        {icon}
      </button>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      title={label}
      onClick={() => toggle(id, price)}
      className="inline-flex h-12 w-12 items-center justify-center"
    >
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white">{icon}</span>
    </button>
  );
}
