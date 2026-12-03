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
    <div className="flex flex-col gap-3 sm:flex-row">
      <a className="btn" href={waHref} target="_blank" rel="noopener noreferrer" onClick={() => track(listingId, "whatsapp_click")}>
        {whatsappLabel}
      </a>
      <a className="btn-ghost" href={telHref} onClick={() => track(listingId, "call_click")}>
        {callLabel}
      </a>
    </div>
  );
}
