/**
 * DDS Level: Angle & Tape — Offline Field Manual Service Worker
 * Pre-caches core routes and shell assets; serves navigations and code/data assets
 * (JS, CSS, JSON) network-first with cache fallback so updates appear immediately,
 * and immutable media (images, fonts) stale-while-revalidate.
 */
const CACHE_PREFIX = "bubble-level-angle-tape-";
const LEGACY_CACHE_NAME = "dds-level-v2026-12-09-1";
const CACHE_NAME = `${CACHE_PREFIX}v2026-12-30-5`;
const PRECACHE_URLS = [
  "./",
  "./guide/",
  "./privacy/",
  "./support/",
  "./support/academy/",
  "./manifest.webmanifest",
  "./assets/css/fonts.css",
  "./assets/css/tokens.css",
  "./assets/css/styles.css",
  "./assets/css/academy.css",
  "./assets/fonts/inter-latin.woff2",
  "./assets/fonts/space-grotesk-latin.woff2",
  "./assets/fonts/jetbrains-mono-latin.woff2",
  "./assets/js/boot.js",
  "./assets/js/i18n.js",
  "./assets/js/site.js",
  "./assets/js/carousel.js",
  "./assets/js/gallery.js",
  "./assets/js/academy.js",
  "./assets/js/vendor/popover-polyfill.min.js",
  "./assets/img/app-icon-sm.webp",
  "./assets/img/favicon-32.png",
  "./assets/img/icon-192.png",
  "./assets/img/screens/01-spirit-level-2d.webp"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: "reload" })))
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                (key.startsWith(CACHE_PREFIX) || key === LEGACY_CACHE_NAME) && key !== CACHE_NAME
            )
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

const offlineResponse = () => new Response(null, { status: 503, statusText: "Offline" });
const matchCached = (request) =>
  caches
    .open(CACHE_NAME)
    .then((cache) =>
      cache
        .match(request)
        .then((hit) => hit || cache.match(request, { ignoreSearch: true }))
    )
    .catch(() => null);

const offlineNavigationResponse = (request) =>
  matchCached(request)
    .then((hit) => hit || caches.open(CACHE_NAME).then((cache) => cache.match("./")))
    .then((hit) => hit || offlineResponse())
    .catch(() => offlineResponse());

const isNetworkFirstAsset = (url, request) =>
  request.destination === "script" ||
  request.destination === "style" ||
  /\.(?:js|css|json|webmanifest)$/i.test(url.pathname);

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    let cacheWrite = Promise.resolve();
    const networkResponse = fetch(request).then((response) => {
      if (response.ok && !response.redirected) {
        cacheWrite = caches
          .open(CACHE_NAME)
          .then((cache) => cache.put(request, response.clone()));
      }
      return response;
    });

    event.waitUntil(networkResponse.then(() => cacheWrite).catch(() => {}));
    event.respondWith(networkResponse.catch(() => offlineNavigationResponse(request)));
    return;
  }

  if (isNetworkFirstAsset(url, request)) {
    let cacheWrite = Promise.resolve();
    const networkResponse = fetch(request).then((response) => {
      if (response.ok && !response.redirected) {
        cacheWrite = caches
          .open(CACHE_NAME)
          .then((cache) => cache.put(request, response.clone()));
      }
      return response;
    });

    event.waitUntil(networkResponse.then(() => cacheWrite).catch(() => {}));
    event.respondWith(
      networkResponse.catch(() => matchCached(request).then((hit) => hit || offlineResponse()))
    );
    return;
  }

  let cacheWrite = Promise.resolve();
  const networkResponse = fetch(request).then((response) => {
    if (response.ok && !response.redirected) {
      cacheWrite = caches
        .open(CACHE_NAME)
        .then((cache) => cache.put(request, response.clone()));
    }
    return response;
  });

  event.waitUntil(networkResponse.then(() => cacheWrite).catch(() => {}));
  event.respondWith(
    matchCached(request).then((cached) => cached || networkResponse.catch(() => offlineResponse()))
  );
});
