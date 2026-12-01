import { errors, jwtVerify, type JWTVerifyGetKey } from 'jose';

export type AccountLookup = (issuer: string, subject: string) => Promise<string | null>;
export type ReadSession = (authorization: string | undefined) => Promise<string | null>;

export function sessionReader(
  options: { issuer: string; audience: string },
  keys: JWTVerifyGetKey,
  lookup: AccountLookup,
): ReadSession {
  return async authorization => {
    const token = /^Bearer ([\w.-]{1,8192})$/i.exec(authorization ?? '')?.[1];
    if (!token) return null;

    let claims;
    try {
      ({ payload: claims } = await jwtVerify(token, keys, {
        ...options,
        algorithms: ['RS256', 'ES256'],
        requiredClaims: ['sub', 'exp'],
      }));
    } catch (error) {
      if (error instanceof errors.JOSEError && !(error instanceof errors.JWKSTimeout)) return null;
      throw error;
    }

    if (typeof claims.sub !== 'string' || !claims.sub.trim() || claims.sub.length > 255) return null;
    return lookup(options.issuer, claims.sub);
  };
}
