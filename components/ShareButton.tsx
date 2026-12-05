"use client";

import { useState } from "react";

// Share this page. On phones it opens the phone's own share sheet (WhatsApp, Facebook, copy...).
// Where that is not available (most computers) it copies the link instead.
export default function ShareButton({
  url,
  title,
  text,
  label,
  copiedLabel,
}: {
  url: string;
  title: string;
  text: string;
  label: string;
  copiedLabel: string;
}) {
  const [note, setNote] = useState("");

  async function share() {
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setNote(copiedLabel);
      setTimeout(() => setNote(""), 3000);
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return; // the person closed the share sheet
      window.prompt(label, url); // last resort: show the link so it can be copied by hand
    }
  }

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={share}
        aria-label={label}
        title={label}
        className="inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-line text-ink hover:bg-surface"
      >
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
          <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
        </svg>
      </button>
      <p role="status" className={`absolute right-0 top-full z-10 m-0 mt-1 whitespace-nowrap rounded-lg bg-ink px-3 py-1 text-xs font-semibold text-bg ${note ? "" : "hidden"}`}>
        {note}
      </p>
    </div>
  );
}
