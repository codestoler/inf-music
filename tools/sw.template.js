'use strict';

const base = self.registration.scope;
const prefix = 'inf-music:' + base + ':';
const cacheName = prefix + '__VERSION__';
const urls = new Set(__FILES__.map(path => new URL(path, base).href));

self.addEventListener('install', event => {
  // Populate one complete edition, including instruments that have never been played.
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(Array.from(urls, url => new Request(url, {cache: 'reload'})))
  ));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  // The Bach and tonic query parameters are read by the page after navigation.
  url.search = '';
  const key = url.href === base ? new URL('index.html', base).href : url.href;
  if (!urls.has(key)) return;
  event.respondWith((async () => {
    const cached = await (await caches.open(cacheName)).match(key);
    return cached || fetch(event.request);
  })());
});
