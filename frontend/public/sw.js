/* travl.js CRM service worker.
 *
 * Navigations stay network-first so a deploy is picked up immediately and fall
 * back to /offline.html when the device is offline. Static assets are served
 * from the cache and refreshed in the background. API and form/public-page
 * requests are never cached: they must show live CRM data.
 */
const VERSION = "trevion-shell-v2";
const PRECACHE = [
  "/offline.html",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/icon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Never cache API or public page/form requests — they must be live.
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/w/") || url.pathname.startsWith("/f/") || url.pathname.startsWith("/portal/") || url.pathname.startsWith("/quote/")) {
    return;
  }

  // Navigations: network-first, fall back to offline page.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(() => caches.match("/offline.html").then((r) => r ?? new Response("Offline", { status: 503 }))),
    );
    return;
  }

  // Static assets: cache-first, refresh in background.
  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req)
        .then((res) => {
          if (res.ok && req.method === "GET") {
            const copy = res.clone();
            caches.open(VERSION).then((cache) => cache.put(req, copy)).catch(() => undefined);
          }
          return res;
        })
        .catch(() => cached);
      return cached ?? fetchPromise;
    }),
  );
});