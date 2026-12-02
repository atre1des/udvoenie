const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const scope = 'https://example.test/udvoenie/';
const publicPaths = new Map([
  ['', 'text/html'], ['app.js', 'text/javascript'], ['style.css', 'text/css'],
  ['manifest.webmanifest', 'application/manifest+json'], ['icon.png', 'image/png'],
  ['icon-192.png', 'image/png'],
]);
const source = fs.readFileSync(path.join(__dirname, '../public/sw.js'), 'utf8');

function worker(fetchResponse) {
  const handlers = {};
  const cached = [];
  vm.runInNewContext(source, {
    URL, Response,
    self: {
      registration: { scope },
      addEventListener: (name, handler) => { handlers[name] = handler; },
    },
    fetch: fetchResponse,
    caches: { open: async () => ({ put: async url => cached.push(url) }) },
  });
  return { handlers, cached };
}

for (const unsafe of ['private', 'no-store', 'wrong-type']) {
  test('precache rejects a ' + unsafe + ' shell response', async () => {
    const { handlers, cached } = worker(async (url, options) => {
      assert.equal(options.credentials, 'omit');
      assert.equal(options.redirect, 'error');
      const path = new URL(url).pathname.slice(new URL(scope).pathname.length);
      const headers = { 'Content-Type': publicPaths.get(path) };
      if (path === '') {
        if (unsafe === 'wrong-type') headers['Content-Type'] = 'application/json';
        else headers['Cache-Control'] = unsafe;
      }
      return new Response('synthetic payload', { headers });
    });
    let installation;
    handlers.install({ waitUntil: promise => { installation = promise; } });
    await assert.rejects(installation, /Public shell response rejected/);
    assert.deepEqual(cached, []);
  });
}

test('API, authorized, and non-shell requests bypass the service worker', () => {
  const { handlers } = worker(async () => { throw new Error('Unexpected network interception'); });
  for (const options of [
    { path: 'api/session', mode: 'navigate' },
    { path: 'api/draft' },
    { path: '?account=private', mode: 'navigate' },
    { path: 'app.js?account=private' },
    { path: 'app.js', authorization: 'Bearer synthetic' },
    { path: '', method: 'POST', mode: 'navigate' },
  ]) {
    const { path, mode = 'cors', method = 'GET', authorization } = options;
    const request = { url: scope + path, mode, method, headers: new Headers(authorization ? { authorization } : {}) };
    handlers.fetch({ request, respondWith: () => assert.fail('Unexpected response override: ' + path) });
  }
});
