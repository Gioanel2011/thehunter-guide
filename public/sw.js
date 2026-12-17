/* TheHunter Field Guide â€“ Offline-Service-Worker (nur Production) */
const CACHE = "cotw-guide-v4";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(["./", "./index.html", "./icon.svg", "./manifest.webmanifest"]);
      // Bilder nachladen; einzelne Fehler dÃ¼rfen die Installation nicht abbrechen.
      try {
        const list = await (await fetch("./media-list.json", { cache: "no-store" })).json();
        await Promise.all(list.map((url) => cache.add(url).catch(() => {})));
      } catch {
        /* ohne Bildliste funktioniert die App weiterhin */
      }
    })()
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(self.location.origin)) return;

  // Navigationen: Netzwerk zuerst, dann gecachte Shell (funktioniert auch offline).
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put("./index.html", copy));
          return response;
        })
        .catch(() => caches.match("./index.html").then((cached) => cached || caches.match("./")))
    );
    return;
  }

  // Assets: Cache zuerst, im Hintergrund aktualisieren.
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
