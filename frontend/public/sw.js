/* Trevion CRM service worker. */
const VERSION = "trevion-shell-v6";
const PRECACHE = ["/offline.html", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()).catch(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

function isApiOrPublic(pathname) {
  return pathname.startsWith("/api/") || pathname.startsWith("/w/") || pathname.startsWith("/f/") || pathname.startsWith("/portal/") || pathname.startsWith("/quote/");
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  if (isApiOrPublic(url.pathname)) return; // let browser handle, no caching

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(() => caches.match("/offline.html").then((r) => r || new Response("Offline", { status: 503, statusText: "Offline" }))),
    );
    return;
  }

  // Network-first for app assets so a deploy never leaves an old bundle in
  // Cache Storage; the cache is only used when the network is unavailable.
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && req.method === "GET") {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => undefined);
        }
        return res;
      })
      .catch(() =>
        caches
          .match(req)
          .then((cached) => cached || new Response("Network error", { status: 503, statusText: "Network Error" })),
      ),
  );
});