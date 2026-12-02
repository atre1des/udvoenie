import assert from 'node:assert/strict';
import test from 'node:test';
import { buildApi } from './app.ts';
import { apiConfig } from './config.ts';
import { healthBody, healthPath } from '../shared/health.ts';

test('health returns only the public readiness contract', async t => {
  const app = buildApi();
  t.after(() => app.close());
  const response = await app.inject(healthPath);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), healthBody);
  assert.equal((await app.inject('/private')).statusCode, 404);
});

test('invalid startup configuration does not expose supplied values', () => {
  const sentinel = 'sensitive-value';
  assert.throws(() => apiConfig({ UDVOENIE_API_PORT: sentinel }), {
    message: 'Set UDVOENIE_API_PORT to an integer from 1 to 65535.',
  });
  assert.deepEqual(apiConfig({}), { host: '127.0.0.1', port: 3001 });
});
