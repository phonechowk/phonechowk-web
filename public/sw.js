// Minimal service worker so browsers treat PhoneChowk as installable.
// It caches nothing, so listings are always fresh.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
