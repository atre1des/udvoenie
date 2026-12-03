import type { FastifyInstance } from 'fastify';
import type { VerifiedIdentity } from './session.ts';

export type AccountLifecycle = {
  verify(authorization: string | undefined): Promise<VerifiedIdentity | null>;
  accept(identity: VerifiedIdentity, policyVersion: string, registration: boolean): Promise<string | null>;
  revoke(identity: VerifiedIdentity): Promise<void>;
};

type Consent = { policyVersion: string; accepted: boolean };

export function registerAccountRoutes(app: FastifyInstance, lifecycle: AccountLifecycle) {
  const consentSchema = {
    type: 'object',
    additionalProperties: false,
    required: ['policyVersion', 'accepted'],
    properties: {
      policyVersion: { type: 'string', minLength: 1, maxLength: 100 },
      accepted: { const: true },
    },
  };

  for (const path of ['/registration', '/consent']) {
    const registration = path === '/registration';
    app.post<{ Body: Consent }>(path, { schema: { body: consentSchema } }, async (request, reply) => {
      reply.header('Cache-Control', 'no-store');
      try {
        const identity = await lifecycle.verify(request.headers.authorization);
        if (!identity) return reply.code(401).send({ error: 'unauthenticated' });

        if (registration && !identity.emailVerified) {
          return reply.code(403).send({ error: 'email_verification_required' });
        }
        const accountId = await lifecycle.accept(identity, request.body.policyVersion, registration);
        if (!accountId) return reply.code(409).send({ error: 'consent_unavailable' });
        return { accountId, policyVersion: request.body.policyVersion };
      } catch {
        return reply.code(503).send({ error: 'session_unavailable' });
      }
    });
  }

  app.post('/logout', async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    try {
      const identity = await lifecycle.verify(request.headers.authorization);
      if (!identity) return reply.code(401).send({ error: 'unauthenticated' });
      await lifecycle.revoke(identity);
      return reply.code(204).send();
    } catch {
      return reply.code(503).send({ error: 'session_unavailable' });
    }
  });
}
