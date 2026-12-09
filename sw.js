/* Offline support: try the network first, fall back to the saved copy. */
const CACHE = 'kids-play-v24';
const FILES = [
  './', 'index.html', 'draw.html', 'color.html', 'quiz.html', 'tower.html', 'memory.html',
  'balloons.html', 'music.html', 'shapes.html', 'css/style.css', 'js/common.js', 'js/draw.js',
  'js/color.js', 'js/quiz.js', 'js/tower.js', 'js/memory.js', 'js/balloons.js', 'js/music.js',
  'js/shapes.js', 'blocks.html', 'js/blocks.js', 'smash.html', 'js/smash.js', 'launch.html', 'js/launch.js', 'js/vendor/matter.min.js', 'shower.html', 'js/shower.js', 'find.html', 'js/find.js', 'pet.html', 'js/pet.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'icons/icon-180.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    // 'no-cache' asks the server whether a file changed, so a page never mixes old and new files
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
