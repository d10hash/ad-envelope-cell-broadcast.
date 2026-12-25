const CACHE = "ad-envelope-shell-v2";
const CORE = ["./","./index.html","./manifest.webmanifest","./styles/main.css","./src/app.js","./src/core/math.js","./src/core/validators.js","./src/services/database.js","./src/services/export.js"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith("ad-envelope-shell-") && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put("./index.html", copy)).catch(() => {});
      }
      return response;
    }).catch(async () => (await caches.match("./index.html")) || new Response("Page indisponible hors ligne.", {
      status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" }
    })));
    return;
  }

  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok && response.type === "basic") {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {});
    }
    return response;
  }).catch(() => new Response("Ressource indisponible hors ligne.", {
    status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" }
  }))));
});
