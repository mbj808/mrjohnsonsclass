/* Piano Club service worker.
   Precaches every file the page needs so a school Mac can keep playing
   after the hotspot is turned off. Scope is /piano/ only.
*/
'use strict';

var CACHE = 'piano-club-v2';
var ASSETS = [
  'index.html',
  'piano.css',
  'piano.js',
  'songs.js',
  'manifest.webmanifest',
  'fonts/nunito.woff2',
  'fonts/noto-music.woff2'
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

function isPianoPath(pathname) {
  return pathname === '/piano' || pathname.indexOf('/piano/') === 0;
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!isPianoPath(url.pathname)) return;

  event.respondWith(caches.open(CACHE).then(function (cache) {
    var path = url.pathname;
    if (path === '/piano' || path.endsWith('/piano/')) {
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
