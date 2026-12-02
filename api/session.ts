import { errors, jwtVerify, type JWTVerifyGetKey } from 'jose';

export type AccountLookup = (issuer: string, subject: string) => Promise<string | null>;
export type ReadSession = (authorization: string | undefined) => Promise<string | null>;

export type VerifiedIdentity = {
  issuer: string;
  subject: string;
  sessionId: string;
  emailVerified: boolean;
};
type VerifiedToken = Omit<VerifiedIdentity, 'sessionId'> & { sessionId: string | null };

export function tokenVerifier(
  options: { issuer: string; audience: string },
  keys: JWTVerifyGetKey,
): (authorization: string | undefined) => Promise<VerifiedToken | null> {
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
    const sid = claims.sid;
    return {
      issuer: options.issuer,
      subject: claims.sub,
      emailVerified: claims.email_verified === true,
      sessionId: typeof sid === 'string' && sid.trim() && sid.length <= 255 ? sid : null,
    };
  };
}

export function sessionReader(
  options: { issuer: string; audience: string },
  keys: JWTVerifyGetKey,
  lookup: AccountLookup,
): ReadSession {
  const verify = tokenVerifier(options, keys);
  return async authorization => {
    const claims = await verify(authorization);
    return claims ? lookup(claims.issuer, claims.subject) : null;
  };
}
