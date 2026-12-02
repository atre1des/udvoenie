import { createRemoteJWKSet, type JWTVerifyGetKey } from 'jose';
import { Pool } from 'pg';
import { tokenVerifier, type VerifiedIdentity } from './session.ts';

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

  return databaseSession(accountPool(connectionString), { issuer, audience }, createRemoteJWKSet(jwks, { timeoutDuration: 3000 }));
}

export function accountPool(connectionString: string) {
  const pool = new Pool({
    connectionString,
    max: 4,
    connectionTimeoutMillis: 3000,
    statement_timeout: 3000,
  });
  pool.on('error', () => console.error('An idle identity database connection failed.'));
  return pool;
}

export function databaseSession(pool: Pool, options: { issuer: string; audience: string }, keys: JWTVerifyGetKey) {
  const token = tokenVerifier(options, keys);
  const verify = async (authorization: string | undefined): Promise<VerifiedIdentity | null> => {
    const claims = await token(authorization);
    return claims?.sessionId ? { ...claims, sessionId: claims.sessionId } : null;
  };
  return accountSession(pool, verify);
}

export function accountSession(pool: Pool, verify: (authorization: string | undefined) => Promise<VerifiedIdentity | null>) {
  const read = async (authorization: string | undefined) => {
    const claims = await verify(authorization);
    if (!claims) return null;
    const { rows } = await pool.query<{ account_id: string | null }>(
      'SELECT udvoenie.active_account_id($1, $2, $3) AS account_id',
      [claims.issuer, claims.subject, claims.sessionId],
    );
    return rows[0]?.account_id ?? null;
  };
  return {
    read,
    lifecycle: {
      verify,
      async accept(claims: VerifiedIdentity, version: string, registration: boolean) {
        const { rows } = await pool.query<{ account_id: string | null }>(
          'SELECT udvoenie.accept_privacy($1, $2, $3, $4, $5) AS account_id',
          [claims.issuer, claims.subject, claims.sessionId, version, registration],
        );
        return rows[0]?.account_id ?? null;
      },
      async revoke(claims: VerifiedIdentity) {
        await pool.query('SELECT udvoenie.revoke_session($1, $2, $3)',
          [claims.issuer, claims.subject, claims.sessionId]);
      },
    },
    close: () => pool.end(),
  };
}
