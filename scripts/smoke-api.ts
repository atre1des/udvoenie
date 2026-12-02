import assert from 'node:assert/strict';
import { healthBody, healthPath } from '../shared/health.ts';

const base = process.argv[2] ?? 'http://127.0.0.1:3001';
const response = await fetch(base.replace(/\/$/, '') + healthPath, {
  redirect: 'error',
  signal: AbortSignal.timeout(10000),
});
assert.equal(response.status, 200);
assert.deepEqual(await response.json(), healthBody);
console.log('API health smoke check passed.');
