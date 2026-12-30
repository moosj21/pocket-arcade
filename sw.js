const CACHE_NAME = 'pocket-arcade-v10';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './js/storage.js',
  './js/audio.js',
  './js/gamepad.js',
  './js/catalog.js',
  './js/app.js',
  './js/games/puddle-piggy.js',
  './js/games/starlight-unicorn.js',
  './js/games/blocky-dash.js',
  './js/games/melody-hop.js',
  './js/games/juicy-slice.js',
  './js/games/castle-studio.js',
  './js/games/candy-rope.js',
  './js/games/swoop-hills.js',
  './js/games/wobble-wheels.js',
  './js/games/snake-arena.js',
  './js/games/rocket-hop.js',
  './js/games/flappy-fizz.js',
  './js/games/star-blaster.js',
  './js/games/super-hopper.js',
  './js/games/brain-boost.js',
  './js/games/fruit-merge.js',
  './js/games/water-sort.js',
  './js/games/block-stack.js',
  './js/games/neon-hockey.js',
  './js/games/mini-rally.js',
  './js/games/critter-bop.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for navigation so Wi-Fi users always get new updates immediately,
  // with instant offline fallback to the cached app shell.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  if (/\.(css|js|json)$/i.test(url.pathname)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        return cached;
      }
      return fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => new Response('', { status: 503, statusText: 'Offline' }));
    })
  );
});
