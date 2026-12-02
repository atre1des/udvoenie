const cacheName = 'udvoenie-shell-v3';
const scope = self.registration.scope;
const shell = new Map([
  ['./', 'text/html'],
  ['./app.js', /(?:java|ecma)script/],
  ['./style.css', 'text/css'],
  ['./manifest.webmanifest', /application\/(?:manifest\+json|json)/],
  ['./icon.png', 'image/png'],
  ['./icon-192.png', 'image/png'],
].map(([path, contentType]) => [new URL(path, scope).href, contentType]));
const root = new URL('./', scope).href;
const index = new URL('./index.html', scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const entries = await Promise.all([...shell].map(async ([url, expectedType]) => {
      const response = await fetch(url, { credentials: 'omit', redirect: 'error', cache: 'reload' });
      const type = response.headers.get('Content-Type')?.split(';')[0].toLowerCase();
      const cacheControl = response.headers.get('Cache-Control') ?? '';
      const matches = typeof expectedType === 'string' ? type === expectedType : expectedType.test(type ?? '');
      if (response.status !== 200 || !matches || /\b(?:private|no-store)\b/i.test(cacheControl)) {
        throw new Error('Public shell response rejected');
      }
      return [url, response];
    }));
    const cache = await caches.open(cacheName);
    await Promise.all(entries.map(([url, response]) => cache.put(url, response)));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('udvoenie-shell-') && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('Authorization')) return;
  const url = request.url.split('#', 1)[0];
  const navigation = request.mode === 'navigate';
  if (navigation ? url !== root && url !== index : !shell.has(url) || url === root) return;

  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(navigation ? root : url, { ignoreVary: true })) ?? Response.error();
  }));
});
