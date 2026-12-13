/* Dravyaguna — offline cache
   HTML: serve from cache instantly, refresh in the background
   Images bundle: cache-first (6.3 MB, downloaded once)            */
var CACHE = "dg-cache-v1";
var IMG = "dravyaguna-img.js";

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(["./", "./dravyaguna.html"]); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (url.pathname.endsWith(IMG)) {
    e.respondWith(caches.open(CACHE).then(function (c) {
      return c.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (resp) {
          if (resp && resp.ok) c.put(req, resp.clone());
          return resp;
        });
      });
    }));
    return;
  }

  if (req.mode === "navigate" || url.pathname.endsWith(".html") || url.pathname === "/") {
    e.respondWith(caches.open(CACHE).then(function (c) {
      return c.match(req).then(function (hit) {
        var net = fetch(req).then(function (resp) {
          if (resp && resp.ok) c.put(req, resp.clone());
          return resp;
        }).catch(function () { return hit; });
        return hit || net;
      });
    }));
  }
});
