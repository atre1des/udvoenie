import assert from 'node:assert/strict';
import test from 'node:test';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { buildApi } from './app.ts';
import { configuredSession } from './session-config.ts';
import { sessionReader } from './session.ts';

const issuer = 'https://identity.example.invalid';
const audience = 'udvoenie-api';
const accountId = '00000000-0000-0000-0000-000000000001';

test('session verifies credentials before resolving an account', async t => {
  const { privateKey, publicKey } = await generateKeyPair('ES256');
  const otherKey = await generateKeyPair('ES256');
  const keys = createLocalJWKSet({ keys: [await exportJWK(publicKey)] });
  const lookups: string[] = [];
  const read = sessionReader({ issuer, audience }, keys, async (verifiedIssuer, subject) => {
    assert.equal(verifiedIssuer, issuer);
    lookups.push(subject);
    if (subject === 'unavailable') throw new Error('private database detail');
    return subject === 'player-a' ? accountId : null;
  });
  const app = buildApi({ read });
  t.after(() => app.close());

  const token = (options: { sub?: string; iss?: string; aud?: string; expires?: number; wrongKey?: boolean } = {}) =>
    new SignJWT({})
      .setProtectedHeader({ alg: 'ES256' })
      .setSubject(options.sub ?? 'player-a')
      .setIssuer(options.iss ?? issuer)
      .setAudience(options.aud ?? audience)
      .setExpirationTime(options.expires ?? Math.floor(Date.now() / 1000) + 60)
      .sign(options.wrongKey ? otherKey.privateKey : privateKey);
  const request = (credential: string) =>
    app.inject({ url: '/session', headers: { authorization: 'Bearer ' + credential } });

  assert.equal((await app.inject('/session')).statusCode, 401);
  for (const options of [
    { iss: 'https://other.example.invalid' }, { aud: 'other' }, { expires: 1 },
    { wrongKey: true }, { sub: ' ' },
  ]) {
    assert.equal((await request(await token(options))).statusCode, 401);
  }
  assert.deepEqual(lookups, []);

  const valid = await request(await token());
  assert.equal(valid.statusCode, 200);
  assert.equal(valid.headers['cache-control'], 'no-store');
  assert.deepEqual(valid.json(), { accountId });
  assert.equal((await request(await token({ sub: 'unmapped' }))).statusCode, 401);

  const unavailable = await request(await token({ sub: 'unavailable' }));
  assert.equal(unavailable.statusCode, 503);
  assert.deepEqual(unavailable.json(), { error: 'session_unavailable' });
  assert.deepEqual(lookups, ['player-a', 'unmapped', 'unavailable']);
});

test('session configuration is opt-in and errors do not echo values', () => {
  assert.equal(configuredSession({}), undefined);
  assert.throws(() => configuredSession({ UDVOENIE_AUTH_DATABASE_URL: 'test-secret' }), {
    message: /^Set UDVOENIE_AUTH_ISSUER/,
  });
});
