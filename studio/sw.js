/* Beat Studio service worker.
   Precaches every file the page needs so a school Mac can keep playing
   after the hotspot is turned off. Scope is /studio/ only.
   Bump CACHE when any precached file changes.
*/
'use strict';

var CACHE = 'beat-studio-v1';
var ASSETS = [
  'index.html',
  'studio.css',
  'engine.js',
  'studio.js',
  'manifest.webmanifest',
  'fonts/nunito.woff2'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ASSETS).then(function () {
        return cache.match('index.html');
      }).then(function (index) {
        if (!index) return;
        return Promise.all([
          cache.put('./', index.clone()),
          cache.put('.', index.clone())
        ]);
      });
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE) return caches.delete(key);
        return null;
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function scopePath() {
  return new URL(self.registration.scope).pathname;
}

function inScope(pathname) {
  var scope = scopePath();
  var bare = scope.replace(/\/$/, '');
  return pathname === bare || pathname.indexOf(scope) === 0;
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!inScope(url.pathname)) return;

  event.respondWith(caches.open(CACHE).then(function (cache) {
    var path = url.pathname;
    var scope = scopePath();
    var bare = scope.replace(/\/$/, '');
    if (path === bare || path === scope || path === scope + 'index.html') {
      return cache.match('index.html').then(function (index) {
        if (index) return index;
        return fetch(req);
      });
    }
    return cache.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
        return res;
      }).catch(function () {
        if (req.mode === 'navigate') return cache.match('index.html');
        return Promise.reject(new Error('offline'));
      });
    });
  }));
});
