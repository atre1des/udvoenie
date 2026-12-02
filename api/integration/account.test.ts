import assert from 'node:assert/strict';
import test from 'node:test';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { Pool } from 'pg';
import { buildApi } from '../app.ts';
import { databaseSession } from '../session-config.ts';

test('registration, consent, account isolation and early revocation through PostgreSQL', async t => {
  const url = process.env.UDVOENIE_TEST_DATABASE_URL;
  assert(url, 'Set UDVOENIE_TEST_DATABASE_URL to a disposable migrated synthetic database.');
  const admin = new Pool({ connectionString: url });
  t.after(() => admin.end());
  const issuer = 'https://synthetic-identity.example.invalid';
  const audience = 'udvoenie-api';
  await admin.query(`INSERT INTO udvoenie.privacy_policy (version, published_at, accepting_consent)
      VALUES ('synthetic-current', now(), true)`);

  const pool = new Pool({ connectionString: url, options: '-c role=udvoenie_account_service' });
  const keys = await generateKeyPair('ES256');
  const jwks = createLocalJWKSet({ keys: [await exportJWK(keys.publicKey)] });
  const app = buildApi(databaseSession(pool, { issuer, audience }, jwks));
  t.after(() => app.close());

  const expiration = Math.floor(Date.now() / 1000) + 300;
  const sign = (subject: string, sid: string | null, emailVerified = true) => new SignJWT({ sid, email_verified: emailVerified })
    .setProtectedHeader({ alg: 'ES256' }).setIssuer(issuer).setAudience(audience)
    .setSubject(subject).setExpirationTime(expiration).sign(keys.privateKey);
  const a = await sign('player-a', 'session-a');
  const b = await sign('player-b', 'session-b');
  const noSession = await sign('player-a', null);
  const send = (token: string, route: string, payload?: object, method: 'GET' | 'POST' = 'POST') =>
    app.inject({ method, url: route, headers: { authorization: 'Bearer ' + token }, payload });
  const consent = { policyVersion: 'synthetic-current', accepted: true };
  const who = (token: string) => send(token, '/session', undefined, 'GET');

  assert.equal((await who(a)).statusCode, 401);
  assert.equal((await send(await sign('player-a', 'session-a', false), '/registration', consent)).statusCode, 403);
  assert.equal((await send(a, '/registration', { ...consent, accepted: false })).statusCode, 400);
  assert.equal((await send(a, '/registration', { ...consent, policyVersion: 'retired' })).statusCode, 409);
  assert.equal((await send(a, '/consent', consent)).statusCode, 409);
  assert.equal((await send(noSession, '/registration', consent)).statusCode, 401);
  assert.equal((await admin.query('SELECT * FROM udvoenie.account')).rowCount, 0);

  const [first, second] = await Promise.all([send(a, '/registration', consent), send(a, '/registration', consent)]);
  assert.equal(first.statusCode, 200);
  assert.equal(second.statusCode, 200);
  const accountA = first.json().accountId;
  assert.equal(second.json().accountId, accountA);
  const registeredB = await send(b, '/registration', consent);
  assert.equal(registeredB.statusCode, 200);
  const accountB = registeredB.json().accountId;
  assert.notEqual(accountA, accountB);
  assert.deepEqual((await who(a)).json(), { accountId: accountA });
  assert.deepEqual((await who(b)).json(), { accountId: accountB });
  assert.equal((await admin.query('SELECT * FROM udvoenie.privacy_consent')).rowCount, 2);
  assert.equal((await send(b, '/consent', { ...consent, accountId: accountA })).statusCode, 400);
  await admin.query("UPDATE udvoenie.privacy_policy SET accepting_consent = false WHERE version = 'synthetic-current'");
  await admin.query("INSERT INTO udvoenie.privacy_policy VALUES ('synthetic-next', now(), true)");
  assert.equal((await send(b, '/consent', consent)).statusCode, 409);
  const nextConsent = { ...consent, policyVersion: 'synthetic-next' };
  assert.equal((await send(b, '/consent', nextConsent)).statusCode, 200);
  assert.equal((await admin.query("SELECT * FROM udvoenie.privacy_consent WHERE policy_version = 'synthetic-next'")).rowCount, 1);

  const logout = await send(a, '/logout');
  assert.equal(logout.statusCode, 204);
  assert.equal((await send(a, '/logout')).statusCode, 204);
  assert(Math.floor(Date.now() / 1000) < expiration);
  assert.equal((await who(a)).statusCode, 401);
  assert.equal((await who(await sign('player-a', 'session-a'))).statusCode, 401);
  assert.equal((await send(a, '/registration', nextConsent)).statusCode, 409);
  assert.equal((await send(a, '/consent', nextConsent)).statusCode, 409);
  assert.deepEqual((await who(await sign('player-a', 'session-a-new'))).json(), { accountId: accountA });
  assert.deepEqual((await who(b)).json(), { accountId: accountB });
  assert.equal((await admin.query('SELECT * FROM udvoenie.revoked_session')).rowCount, 1);
  await assert.rejects(pool.query('SELECT * FROM udvoenie.identity'), { code: '42501' });
});
