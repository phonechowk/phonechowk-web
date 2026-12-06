"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

type Prompt = Event & { prompt: () => Promise<void> };

// The browser offers the install prompt only once, so it is kept here and shared by the banner and the footer button.
let deferred: Prompt | null = null;
let registered = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function setup() {
  if (registered || typeof window === "undefined") return;
  registered = true;
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e as Prompt; emit(); });
  window.addEventListener("appinstalled", () => { deferred = null; emit(); });
}

const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
const DISMISS_KEY = "pc-install-dismissed";

// variant "banner": slim bar at the top of the phones page, phones only, can be closed (then shrinks to a small "Install app" line that stays).
// variant "footer": small backup button in the footer.
// Hidden when the site already runs as an installed app.
export default function InstallApp({ variant = "footer" }: { variant?: "banner" | "footer" }) {
  const prompt = useSyncExternalStore(subscribe, () => deferred, () => null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(true);
  const [dismissed, setDismissed] = useState(true);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    setup();
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    try {
      setDismissed(Boolean(localStorage.getItem(DISMISS_KEY)));
    } catch {
      setDismissed(false);
    }
  }, []);

  if (installed || (!prompt && !ios)) return null;

  async function install() {
    if (prompt) { await prompt.prompt(); deferred = null; emit(); }
    else setHelp((v) => !v);
  }
  function close() {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { /* ignore */ }
    setDismissed(true);
  }

  if (variant === "banner" && dismissed) {
    return (
      <div className="mb-2 sm:hidden">
        <button type="button" onClick={install} className="inline-flex min-h-12 items-center gap-2 bg-transparent p-0 text-sm font-semibold text-link underline">
          <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></svg>
          Install app
        </button>
        {help && <p role="status" className="m-0 text-sm text-muted">On iPhone: tap the Share button in Safari, then &ldquo;Add to Home Screen&rdquo;.</p>}
      </div>
    );
  }

  if (variant === "banner") {
    return (
      <div role="region" aria-label="Install app" className="relative mb-4 rounded-2xl border border-line bg-soft p-3 sm:hidden">
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute -right-2 -top-2 inline-flex h-7 w-7 items-center justify-center rounded-full border border-line bg-bg text-base leading-none text-muted before:absolute before:-inset-3 before:content-['']"
        >
          &times;
        </button>
        <div className="flex items-center gap-3">
          <img src="/icon-192.png" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-xl" />
          <p className="m-0 min-w-0 flex-1 text-sm font-bold leading-snug">Get the PhoneChowk app on your phone</p>
          <button type="button" onClick={install} className="btn shrink-0 !min-h-12 !px-5 !text-sm">Install</button>
        </div>
        {help && <p role="status" className="m-0 mt-2 text-sm text-muted">On iPhone: tap the Share button in Safari, then &ldquo;Add to Home Screen&rdquo;.</p>}
      </div>
    );
  }

  return (
    <div className="mt-3">
      <button type="button" className="btn-ghost !min-h-12 !px-4 !text-sm" onClick={install}>Install PhoneChowk app</button>
      {help && <p role="status" className="m-0 mt-2 text-sm text-muted">On iPhone: tap the Share button in Safari, then &ldquo;Add to Home Screen&rdquo;.</p>}
    </div>
  );
}
