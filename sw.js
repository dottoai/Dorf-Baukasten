/* Offline-Unterstützung für alle Ortsseiten des Dorf-Baukastens.
   - Baukasten-Dateien (CSS, JS, Schrift): erst Zwischenspeicher, im Hintergrund aktualisieren
   - Seiten und ort.json: erst Netz, bei Funkloch der zuletzt geladene Stand */
const VERSION = "dorf-v1";

self.addEventListener("install", (e) => { self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return; // fremde Dienste nie zwischenspeichern

  const istBaukasten = /\/baukasten\//.test(url.pathname) || /\.(png|svg|woff2?)$/.test(url.pathname);
  if (istBaukasten) {
    e.respondWith(caches.open(VERSION).then(async (cache) => {
      const hit = await cache.match(req);
      const net = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  e.respondWith(fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req).then((hit) => hit || new Response("Offline – bitte später erneut versuchen.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }))));
});
