/* Today planner - keeps a saved copy on the device so the Home Screen / Dock icon opens with no internet.
   His ticks and history are NOT here; they stay in the app's own storage on his device. */
var CACHE = 'today-v1';
var FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    // Try for a newer version (max 3 seconds), otherwise open the saved copy right away
    var net = fetch(e.request).then(function (r) {
      if (r && r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put('./index.html', copy); }); }
      return r;
    });
    var timeout = new Promise(function (_, no) { setTimeout(no, 3000); });
    e.respondWith(Promise.race([net, timeout]).catch(function () {
      return caches.match('./index.html').then(function (r) { return r || net; });
    }));
    return;
  }
  e.respondWith(caches.match(e.request).then(function (r) { return r || fetch(e.request); }));
});
