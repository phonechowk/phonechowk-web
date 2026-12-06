"use client";

import Link from "next/link";
import { useSaved } from "./useSaved";
import { fmt, t } from "@/lib/strings";

// "Saved (2)" link shown above the phone list.
export default function SavedLink() {
  const { ids } = useSaved();
  return (
    <Link href="/saved" className="inline-flex min-h-12 shrink-0 items-center gap-1 rounded-full border-2 border-line px-4 text-sm font-semibold text-ink no-underline hover:border-brand">
      <span aria-hidden="true">&hearts;</span> {ids.length ? fmt(t.saved.linkCount, { n: ids.length }) : t.saved.link}
    </Link>
  );
}
