import assert from 'node:assert/strict';
import test from 'node:test';
import { firebaseSession } from './firebase-session.ts';

test('Firebase account API is opt-in and staging requires an allowlist', () => {
  assert.equal(firebaseSession({}), undefined);
  assert.throws(() => firebaseSession({
    UDVOENIE_FIREBASE_PROJECT_ID: 'udvoenie-test',
    UDVOENIE_FIREBASE_WEB_API_KEY: 'synthetic',
    UDVOENIE_STAGING_POLICY_VERSION: 'v1',
    UDVOENIE_AUTH_DATABASE_URL: 'postgresql://localhost/example',
  }), /staging test emails/);
});

test('rejects insecure Firebase emulator tokens on Render and non-demo projects', () => {
  const env = {
    UDVOENIE_FIREBASE_PROJECT_ID: 'demo-udvoenie',
    UDVOENIE_FIREBASE_WEB_API_KEY: 'synthetic',
    UDVOENIE_STAGING_POLICY_VERSION: 'v1',
    UDVOENIE_AUTH_DATABASE_URL: 'postgresql://localhost/example',
    FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099',
  };
  for (const overrides of [
    { RENDER: 'true' }, { NODE_ENV: 'production' },
    { UDVOENIE_FIREBASE_PROJECT_ID: 'udvoenie-live' },
    { FIREBASE_AUTH_EMULATOR_HOST: '192.0.2.1:9099' },
  ]) assert.throws(() => firebaseSession({ ...env, ...overrides }), /local loopback Auth Emulator only/);
});
