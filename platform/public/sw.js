// Service worker tối giản cho ứng dụng trạm: trang /tram và tài nguyên tĩnh dùng được khi mất mạng.
const CACHE = "duatex-tram-v1";
const SHELL = ["/tram", "/manifest.webmanifest", "/icon.svg", "/samples/xo-tho-A.svg", "/samples/xo-tho-B.svg", "/samples/xo-tho-C.svg"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/samples/")) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); return res; })));
    return;
  }
  if (url.pathname === "/tram" || url.pathname.startsWith("/api/station/farmers")) {
    e.respondWith(fetch(e.request).then((res) => { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); return res; }).catch(() => caches.match(e.request)));
  }
});
