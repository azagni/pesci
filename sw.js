// Service worker: app utilizzabile anche senza rete (al lago!)
const APP = "pesci-app-v1", IMG = "pesci-img-v1";
const FILES = ["./", "index.html", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(
    ks.filter(k => k !== APP && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.hostname === "upload.wikimedia.org") {
    // foto dei pesci: prima dalla cache, poi dalla rete (e la salvo)
    e.respondWith(caches.open(IMG).then(async c => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const r = await fetch(e.request);
      c.put(e.request, r.clone());
      return r;
    }));
  } else if (u.origin === location.origin) {
    // file dell'app: rete se c'è (aggiornamenti), altrimenti cache
    e.respondWith(fetch(e.request).then(r => {
      const copia = r.clone();
      caches.open(APP).then(c => c.put(e.request, copia));
      return r;
    }).catch(() => caches.match(e.request)));
  }
});
