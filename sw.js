const CACHE = "truck-work-log-v46-v6-0-0";
const ASSETS = [
  "./", "./index.html", "./style.css", "./enhance.css", "./contrast.css", "./v6-design.css",
  "./app.js", "./enhance.js", "./payroll.js", "./i18n.js", "./config.js",
  "./manifest.json", "./manifest-es.json", "./manifest-pt.json", "./manifest-ro.json",
  "./manifest-en.json", "./manifest-fr.json", "./manifest-it.json", "./manifest-de.json",
  "./icon.svg", "./icon-192.png", "./icon-512.png", "./camion.jpg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS.map(url => new Request(url, { cache: "reload" }))))
  );
});

// La nueva versión espera a que el usuario pulse «Actualizar ahora».
self.addEventListener("message", event => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith("truck-work-log-") && key !== CACHE)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  // HTML siempre intenta consultar GitHub Pages; si no hay conexión usa la copia local.
  if (request.mode === "navigate") {
    event.respondWith(fetch(request)
      .then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put("./index.html", copy));
        }
        return response;
      })
      .catch(() => caches.match(request).then(cached => cached || caches.match("./index.html"))));
    return;
  }

  // Los recursos de la versión instalada se sirven desde su caché, con red como respaldo.
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response && response.ok) {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(request, copy));
    }
    return response;
  })));
});
