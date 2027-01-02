// Offline support: keeps a copy of the checklist page on the iPad so it opens with no WiFi.
const CACHE = "tk-checklist-v22";
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(["./", "./index.html", "./dashboard.html", "./cleaning.html", "./config.js"]))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;      // Google Sheet calls always go to the internet
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })   // online: newest page, save a copy
    .catch(() => caches.match(e.request).then(r => r || caches.match("./index.html"))));                                                  // offline: use the saved copy
});
