"use client";

import { useEffect, useState } from "react";

type Prompt = Event & { prompt: () => Promise<void> };

// "Install app" button for the footer.
// Android/Chrome: opens the real install prompt. iPhone: shows the Share > Add to Home Screen steps.
// Hidden when the site is already running as an installed app.
export default function InstallApp() {
  const [deferred, setDeferred] = useState<Prompt | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(true);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => { e.preventDefault(); setDeferred(e as Prompt); };
    const onDone = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onDone);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onDone);
    };
  }, []);

  if (installed || (!deferred && !ios)) return null;

  return (
    <div className="mt-3">
      <button
        type="button"
        className="btn-ghost !min-h-12 !px-4 !text-sm"
        onClick={async () => {
          if (deferred) { await deferred.prompt(); setDeferred(null); }
          else setHelp((v) => !v);
        }}
      >
        Install PhoneChowk app
      </button>
      {help && (
        <p role="status" className="m-0 mt-2 text-sm text-muted">
          On iPhone: tap the Share button in Safari, then &ldquo;Add to Home Screen&rdquo;.
        </p>
      )}
    </div>
  );
}
