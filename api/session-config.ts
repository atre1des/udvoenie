import { createRemoteJWKSet } from 'jose';
import { Pool } from 'pg';
import { sessionReader } from './session.ts';

export function configuredSession(env: NodeJS.ProcessEnv) {
  const issuer = env.UDVOENIE_AUTH_ISSUER;
  const audience = env.UDVOENIE_AUTH_AUDIENCE;
  const keyUrl = env.UDVOENIE_AUTH_JWKS_URL;
  const connectionString = env.UDVOENIE_AUTH_DATABASE_URL;
  if (![issuer, audience, keyUrl, connectionString].some(value => value !== undefined)) return undefined;
  if (!issuer || !audience?.trim() || !keyUrl || !connectionString) {
    throw new Error('Set UDVOENIE_AUTH_ISSUER, UDVOENIE_AUTH_AUDIENCE, UDVOENIE_AUTH_JWKS_URL and UDVOENIE_AUTH_DATABASE_URL together.');
  }

  let jwks: URL;
  try {
    jwks = new URL(keyUrl);
    for (const url of [new URL(issuer), jwks]) {
      if (url.protocol !== 'https:' || url.username || url.password || url.hash) throw new Error();
    }
    if (!['postgres:', 'postgresql:'].includes(new URL(connectionString).protocol)) throw new Error();
  } catch {
    throw new Error('Set UDVOENIE_AUTH_ISSUER and UDVOENIE_AUTH_JWKS_URL to HTTPS URLs and UDVOENIE_AUTH_DATABASE_URL to a PostgreSQL URL.');
  }

  const pool = new Pool({
    connectionString,
    max: 4,
    connectionTimeoutMillis: 3000,
    statement_timeout: 3000,
  });
  pool.on('error', () => console.error('An idle identity database connection failed.'));
  const read = sessionReader({ issuer, audience }, createRemoteJWKSet(jwks, { timeoutDuration: 3000 }),
    async (verifiedIssuer, subject) => {
      const { rows } = await pool.query<{ account_id: string | null }>(
        'SELECT udvoenie.lookup_account_id($1, $2) AS account_id',
        [verifiedIssuer, subject],
      );
      return rows[0]?.account_id ?? null;
    });
  return { read, close: () => pool.end() };
}
