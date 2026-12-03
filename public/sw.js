const cacheName = 'udvoenie-shell-v2-auth';
const shell = ['./', './app.js', './style.css', './manifest.webmanifest', './icon.png', './icon-192.png'];
const root = new URL('./', self.registration.scope).href;
const index = new URL('./index.html', self.registration.scope).href;
const shellURLs = new Set(shell.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(shell)));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('udvoenie-shell-') && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || event.request.headers.has('Authorization')) return;
  const url = event.request.url.split('#', 1)[0];
  if (event.request.mode === 'navigate' && (url === root || url === index)) {
    event.respondWith(fetch(event.request).catch(() => caches.match(root, { cacheName, ignoreVary: true })));
  } else if (shellURLs.has(event.request.url)) {
    event.respondWith(fetch(event.request).catch(() => caches.match(event.request, { cacheName, ignoreVary: true })));
  }
});
