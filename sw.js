// Network first, falling back to the cached copy when offline.
// This way your edits show up on reload during development.
const CACHE = 'meepl-v6';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'analytics.js',
  'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'share.png', 'skin-light.css', 'skin-dark.css', 'theme.js',
  'art-compass-faint.svg', 'art-compass.svg', 'art-corner-bl.svg', 'art-corner-br.svg',
  'art-corner-tl.svg', 'art-corner-tr.svg', 'art-fan-dialog.svg', 'art-fan-row.svg',
  'art-fan-winner.svg', 'art-fan.svg', 'art-grain-faint.svg',
  'art-grain.svg', 'art-map.svg', 'art-mottle.svg', 'art-seal-brown.svg',
  'art-seal-cream.svg',
  'font-cinzel-700.woff2', 'font-cinzel-900.woff2', 'font-marcellus.woff2',
  'font-fell.woff2', 'font-cormorant.woff2'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // Only the app's own files are kept, not the visit counter's.
  if (new URL(event.request.url).origin !== location.origin) return;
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
