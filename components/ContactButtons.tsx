"use client";

import { useEffect } from "react";

type EventType = "view" | "whatsapp_click" | "call_click";

// Sends a tiny event to /api/event so shops can later see views and contact clicks.
// It never blocks the link, and any failure is ignored.
function track(listingId: string, type: EventType) {
  try {
    const body = JSON.stringify({ listingId, type });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/event", new Blob([body], { type: "application/json" }));
    } else {
      fetch("/api/event", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true });
    }
  } catch {
    /* ignore */
  }
}

export default function ContactButtons({
  listingId,
  waHref,
  telHref,
  whatsappLabel,
  callLabel,
}: {
  listingId: string;
  waHref: string;
  telHref: string;
  whatsappLabel: string;
  callLabel: string;
}) {
  useEffect(() => {
    track(listingId, "view");
  }, [listingId]);

  return (
    <div className="grid grid-cols-3 gap-3">
      <a
        className="btn-wa col-span-2 gap-2"
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track(listingId, "whatsapp_click")}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.7-5.4A8.4 8.4 0 1 1 21 11.5Z" />
        </svg>
        {whatsappLabel}
      </a>
      <a className="btn-ghost" href={telHref} aria-label={callLabel} title={callLabel} onClick={() => track(listingId, "call_click")}>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" />
        </svg>
      </a>
    </div>
  );
}
