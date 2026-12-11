'use strict';

const base = self.registration.scope;
const prefix = 'inf-music:' + base + ':';
const cacheName = prefix + 'c97e22dd608778c1fcca8cd2';
const urls = new Set(["accompaniment.js", "app.js", "assets/FluidR3-COPYING.txt", "assets/FluidR3Mono/FluidR3MonoChangeLog.txt", "assets/FluidR3Mono/FluidR3Mono_License.md", "assets/FluidR3Mono/fflate-LICENSE.txt", "assets/FluidR3Mono/spessasynth_core-LICENSE.txt", "assets/FluidR3Mono/stb-vorbis-LICENSE.txt", "assets/FluidR3Mono/synth.js", "assets/acoustic_bass.js", "assets/acoustic_grand_piano.js", "assets/acoustic_guitar_nylon.js", "assets/acoustic_guitar_steel.js", "assets/cello.js", "assets/clarinet.js", "assets/french_horn.js", "assets/jazzkit.js", "assets/music_box.js", "assets/orchestral_harp.js", "assets/rockkit.js", "assets/synth_bass_1.js", "assets/tr808.js", "assets/violin.js", "assets/音色授权.html", "audio.js", "bach-credits.html", "bach-works.js", "catalog.js", "drums.js", "ensemble.js", "gm-library.js", "gm-presets.js", "harmony.js", "index.html", "melody.js", "monitors.js", "notation.js", "offline.js", "orchestration.js", "palette.css", "performance.js", "phrase-timeline.js", "random.js", "reference.html", "registers.js", "rhythms.js", "stage.css", "stage.html", "stage.js", "studio.css", "studio.js", "study.html", "style.css", "styles.js", "theme.js"].map(path => new URL(path, base).href));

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
