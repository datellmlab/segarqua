// Service worker offline-first (hand-written, setara Serwist untuk kebutuhan ini).
// - App shell + halaman utama di-cache saat install (cache-first).
// - GET /api/products di-runtime-cache (stale-while-revalidate).
// - POST (order/delivery/sync) TIDAK di-cache — ditulis ke IndexedDB outbox
//   oleh aplikasi, lalu di-replay saat online (lihat src/lib/offline/outbox.ts).
const CACHE = "segarqua-v1";
const SHELL = ["/", "/driver", "/manifest.webmanifest"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (url.pathname === "/api/products") {
    e.respondWith(
      caches.open(CACHE).then(async (cache) => {
        try { const res = await fetch(e.request); if (res.ok) cache.put(e.request, res.clone()); return res; }
        catch { const hit = await cache.match(e.request); if (hit) return hit; throw new Error("offline"); }
      }),
    );
    return;
  }
  if (url.origin === location.origin) {
    e.respondWith(
      caches.match(e.request).then((hit) => hit ?? fetch(e.request).catch(() => caches.match("/driver"))),
    );
  }
});
