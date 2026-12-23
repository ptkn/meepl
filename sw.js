// Network first, falling back to the cached copy when offline.
// This way your edits show up on reload during development.
const CACHE = 'meepl-v2';
const FILES = ['./', 'index.html', 'style.css', 'app.js',
  'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'themes.css', 'theme.js',
  'font-cinzel-700.woff2', 'font-cinzel-900.woff2', 'font-marcellus.woff2',
  'font-fell.woff2', 'font-cormorant.woff2'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
