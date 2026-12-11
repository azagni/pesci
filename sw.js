// Service worker: app utilizzabile anche senza rete (al lago!)
// File dell'app: sempre dalla rete scavalcando la cache HTTP (GitHub Pages ha max-age=600),
// la copia in cache serve solo quando la rete manca.
const APP = "pesci-app-v3", IMG = "pesci-img-v1";
const FILES = ["./", "index.html", "manifest.json", "version.json", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(APP)
    .then(c => c.addAll(FILES.map(f => new Request(f, {cache: "no-store"}))))
    .then(() => self.skipWaiting()));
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
    const chiave = u.pathname.endsWith("/") ? new Request("./") : e.request;
    e.respondWith(fetch(u.pathname, {cache: "no-store"}).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(APP).then(c => c.put(chiave, copia)); }
      return r;
    }).catch(() => caches.match(chiave, {ignoreSearch: true})));
  }
});
