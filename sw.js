// Epochenschuss Service Worker
// Eigene Dateien "network first" (online immer die neueste Version), offline aus dem Cache.
// Schriften "cache first". Bei jeder Veröffentlichung VERSION erhöhen, damit alte Caches verschwinden.
const VERSION = '0.9.20';
const CACHE = 'es-' + VERSION;
const FONTS = 'es-fonts';
const APP = [
  './',
  './index.html',
  './core.js',
  './render.js',
  './res-render.js',
  './farm-render.js',
  './bot-draw.js',
  './animal-render.js',
  './minigames.js',
  './minigames2.js',
  './crafting.js',
  './tutorial.js',
  './lessons.js',
  './game.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== FONTS).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(c => c.match(req).then(hit => hit || fetch(req).then(res => { c.put(req, res.clone()); return res; }))));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html')))
  );
});
