"use client";

import { useRouter } from "next/navigation";

// An Android-style back arrow. On public pages it goes back one step in the visitor's history
// (so the phone list keeps its filters and scroll). If the visitor landed here directly
// (for example from a WhatsApp link) it goes to `href` instead.
export default function BackLink({ href, label, history = true }: { href: string; label: string; history?: boolean }) {
  const router = useRouter();
  return (
    <a
      href={href}
      aria-label={label}
      title={label}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        if (history && window.__pcInApp) router.back();
        else router.push(href);
      }}
      className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-line text-ink no-underline hover:bg-surface"
    >
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 12H5M11 6l-6 6 6 6" />
      </svg>
    </a>
  );
}
