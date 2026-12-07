/**
 * Practice-Room Offline Service Worker for The Complete Musician (5th ed.) ZH Web App
 * - Core shell (HTML/CSS/JS): Network-first with offline fallback (instant updates on deploy)
 * - Heavy static assets (1,006 score PNGs & 37 lazy chapter JS chunks): Cache-first for offline speed
 */
const CACHE_NAME = "complete-musician-5e-zh-v7";
const CORE_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./favicon.svg",
  "./manifest.json",
  "./data/book-index.js",
  "./data/glossary-data.js",
  "./js/audio-engine.js",
  "./js/midi-engine.js",
  "./js/interactives.js",
  "./js/score-export.js",
  "./js/pedagogy-labs.js",
  "./js/aural-studio.js",
  "./js/study-workbench.js",
  "./js/chapter-workbook.js",
  "./js/app.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_SHELL))
      .then(() => self.skipWaiting())
      .catch(() => {})
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const isHeavyStatic =
    url.pathname.includes("/media/") ||
    url.pathname.includes("/data/chapters/") ||
    url.pathname.includes("/data/search-index.js");

  if (isHeavyStatic) {
    // Cache-first for score PNGs & chapter bundles
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((resp) => {
          if (resp && resp.status === 200) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
          }
          return resp;
        });
      })
    );
  } else {
    // Network-first for HTML/CSS/JS shell so GitHub Pages updates appear immediately
    event.respondWith(
      fetch(event.request)
        .then((resp) => {
          if (resp && resp.status === 200) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
          }
          return resp;
        })
        .catch(() => caches.match(event.request))
    );
  }
});
