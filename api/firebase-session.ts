import { applicationDefault, deleteApp, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { accountPool, accountSession } from './session-config.ts';

const rejected = new Set([
  'auth/argument-error', 'auth/invalid-id-token', 'auth/id-token-expired',
  'auth/id-token-revoked', 'auth/user-disabled', 'auth/user-not-found',
]);

export function firebaseSession(env: NodeJS.ProcessEnv) {
  const projectId = env.UDVOENIE_FIREBASE_PROJECT_ID;
  const emulator = env.FIREBASE_AUTH_EMULATOR_HOST;
  if (!projectId && !emulator) return undefined;
  const apiKey = env.UDVOENIE_FIREBASE_WEB_API_KEY;
  const policyVersion = env.UDVOENIE_STAGING_POLICY_VERSION;
  const database = env.UDVOENIE_AUTH_DATABASE_URL;
  const allowed = new Set((env.UDVOENIE_STAGING_TEST_EMAILS ?? '').split(',').map(email => email.trim().toLowerCase()).filter(Boolean));
  if (!projectId || !/^[a-z][a-z0-9-]{4,29}$/.test(projectId) || !apiKey || !policyVersion ||
      policyVersion.length > 100 || !database || (!emulator && allowed.size === 0)) {
    throw new Error('Set UDVOENIE_FIREBASE_PROJECT_ID, UDVOENIE_FIREBASE_WEB_API_KEY, UDVOENIE_STAGING_POLICY_VERSION, UDVOENIE_AUTH_DATABASE_URL and staging test emails.');
  }
  if (emulator && (env.NODE_ENV === 'production' || env.RENDER || !projectId.startsWith('demo-') ||
      !/^127\.0\.0\.1:[0-9]{1,5}$/.test(emulator))) {
    throw new Error('Set UDVOENIE_FIREBASE_PROJECT_ID to a demo project for the local loopback Auth Emulator only.');
  }
  const instance = initializeApp({
    projectId,
    ...(emulator ? {} : { credential: applicationDefault() }),
  }, 'udvoenie');
  const auth = getAuth(instance);
  const pool = accountPool(database);
  const session = accountSession(pool, async authorization => {
    const token = /^Bearer ([\w.-]{1,8192})$/i.exec(authorization ?? '')?.[1];
    if (!token) return null;
    try {
      const claims = await auth.verifyIdToken(token, true);
      if (!emulator && !allowed.has(claims.email?.toLowerCase() ?? '')) return null;
      if (!Number.isSafeInteger(claims.auth_time) || claims.auth_time <= 0) return null;
      return {
        issuer: claims.iss,
        subject: claims.uid,
        sessionId: 'firebase:' + claims.auth_time,
        emailVerified: claims.email_verified === true,
      };
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && rejected.has(String(error.code))) return null;
      throw error;
    }
  });
  return {
    ...session,
    publicConfig: {
      projectId, apiKey, policyVersion,
      authDomain: projectId + '.firebaseapp.com',
      emulator: emulator ? 'http://' + emulator : null,
      appleEnabled: env.UDVOENIE_FIREBASE_APPLE_ENABLED === 'true',
    },
    close: async () => {
      await Promise.all([session.close(), deleteApp(instance)]);
    },
  };
}
