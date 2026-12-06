"use client";

import Link from "next/link";
import { useSaved } from "./useSaved";
import { fmt, t } from "@/lib/strings";

// "Saved (2)" link shown above the phone list.
export default function SavedLink() {
  const { ids } = useSaved();
  return (
    <Link href="/saved" className="inline-flex min-h-12 shrink-0 items-center gap-1 rounded-full border-2 border-line px-4 text-sm font-semibold text-ink no-underline hover:border-brand">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z" /></svg> {ids.length ? fmt(t.saved.linkCount, { n: ids.length }) : t.saved.link}
    </Link>
  );
}
