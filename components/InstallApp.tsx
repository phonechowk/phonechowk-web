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
const DISMISS_DAYS = 14;

// variant "banner": slim bar at the top of the phones page, phones only, can be closed (comes back after 14 days).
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
      const at = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
      setDismissed(Boolean(at) && Date.now() - at < DISMISS_DAYS * 86400000);
    } catch {
      setDismissed(false);
    }
  }, []);

  if (installed || (!prompt && !ios)) return null;
  if (variant === "banner" && dismissed) return null;

  async function install() {
    if (prompt) { await prompt.prompt(); deferred = null; emit(); }
    else setHelp((v) => !v);
  }
  function close() {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { /* ignore */ }
    setDismissed(true);
  }

  if (variant === "banner") {
    return (
      <div role="region" aria-label="Install app" className="mb-4 rounded-2xl border border-line bg-soft p-3 sm:hidden">
        <div className="flex items-center gap-3">
          <img src="/icon-192.png" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-xl" />
          <p className="m-0 min-w-0 flex-1 text-sm font-bold leading-snug">Get the PhoneChowk app on your phone</p>
          <button type="button" onClick={install} className="btn shrink-0 !min-h-12 !px-4 !text-sm">Install</button>
          <button type="button" onClick={close} aria-label="Close" className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl text-muted">&times;</button>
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
