"use client";

import { useSaved } from "./useSaved";
import { t } from "@/lib/strings";

// The heart. "overlay" sits on a phone photo (cards); "bordered" matches the share button (phone page).
export default function SaveButton({ id, name, variant = "overlay" }: { id: string; name: string; variant?: "overlay" | "bordered" }) {
  const { has, toggle } = useSaved();
  const on = has(id);
  const label = `${on ? t.saved.unsave : t.saved.save}: ${name}`;
  const heart = (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 2.8 4.5 6.4 4.5c2 0 3.6 1.1 4.6 2.7h2c1-1.6 2.6-2.7 4.6-2.7 3.6 0 5.5 3.7 4 7.2C19.5 16.4 12 21 12 21z" />
    </svg>
  );
  if (variant === "bordered") {
    return (
      <button
        type="button"
        aria-pressed={on}
        aria-label={label}
        title={label}
        onClick={() => toggle(id)}
        className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 hover:bg-surface ${on ? "border-brand text-brand" : "border-line text-ink"}`}
      >
        {heart}
      </button>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      title={label}
      onClick={() => toggle(id)}
      className="inline-flex h-12 w-12 items-center justify-center"
    >
      <span className={`inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/60 ${on ? "text-brand" : "text-white"}`}>{heart}</span>
    </button>
  );
}
