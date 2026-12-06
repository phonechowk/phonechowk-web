"use client";

import Link from "next/link";
import { useSaved } from "./useSaved";
import { fmt, t } from "@/lib/strings";

// The bookmark in the top bar, with the number of saved phones. Opens the Saved page.
export default function SavedLink({ className = "" }: { className?: string }) {
  const { ids } = useSaved();
  const n = ids.length;
  const label = n ? fmt(t.saved.linkCount, { n }) : t.saved.link;
  return (
    <Link
      href="/saved"
      aria-label={label}
      title={label}
      className={`relative inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-line text-ink no-underline hover:bg-surface ${className}`}
    >
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill={n ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z" />
      </svg>
      {n > 0 && (
        <span aria-hidden="true" className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs font-extrabold leading-none text-[#14181f]">
          {n}
        </span>
      )}
    </Link>
  );
}
