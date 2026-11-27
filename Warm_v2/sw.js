var CACHE_NAME = 'teplohod-v3-cache-v1';
var ASSETS = [
  './',
  './index.html',
  './style.css',
  './qr.png',
  './dlc/dlc_cities.js',
  './dlc/dlc_houses.js',
  './dlc/dlc_materials.js',
  './dlc/dlc_boilers.js',
  './dlc/dlc_emitters.js',
  './engine.js',
  './render/render_house.js',
  './render/render_ui.js',
  './render/render_boiler.js',
  './render/render_emitters.js',
  './render/render_report.js',
  './app.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME; })
            .map(function (k) { return caches.delete(k); })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function (e) {
  e.respondWith(
    caches.match(e.request).then(function (cached) {
      return cached || fetch(e.request);
    })
  );
});
