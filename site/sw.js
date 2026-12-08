/* Service worker : le site s'ouvre même hors connexion (dernière version vue).
   Données (citations, calendrier) et pages : réseau d'abord, cache en secours.
   Reste du site (css, js, icônes) : cache d'abord, mis à jour en arrière-plan. */
const CACHE = "tribun-v2";
const COQUILLE = ["/", "/style.css?v=3", "/app.js?v=3", "/jeu.js?v=3", "/lecteur.js?v=3", "/citations.json", "/calendrier.json", "/manifest.webmanifest", "/icones/icone-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(COQUILLE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/clips/")) return;
  const reseauDabord = e.request.mode === "navigate" || url.pathname.endsWith(".json");
  if (reseauDabord) {
    e.respondWith(fetch(e.request).then((r) => {
      if (r.ok) { const copie = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copie)); }
      return r;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match("/"))));
  } else {
    e.respondWith(caches.match(e.request).then((cache) => {
      const reseau = fetch(e.request).then((r) => {
        if (r.ok) { const copie = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copie)); }
        return r;
      }).catch(() => cache);
      return cache || reseau;
    }));
  }
});
