import Fastify from 'fastify';
import { healthBody, healthPath, healthSchema } from '../shared/health.ts';
import { registerAccountRoutes, type AccountLifecycle } from './account-routes.ts';
import type { ReadSession } from './session.ts';

export function buildApi(session?: { read: ReadSession; close?: () => Promise<void>; lifecycle?: AccountLifecycle; publicConfig?: object }) {
  const app = Fastify({ ajv: { customOptions: { removeAdditional: false } } });
  app.get(healthPath, { schema: { response: { 200: healthSchema } } }, async () => healthBody);
  if (session) {
    if (session.publicConfig) {
      app.get('/auth/config', async (_request, reply) => reply.header('Cache-Control', 'no-store').send(session.publicConfig));
    }
    if (session.lifecycle) registerAccountRoutes(app, session.lifecycle);
    const close = session.close;
    if (close) app.addHook('onClose', async () => close());
    app.get('/session', async (request, reply) => {
      reply.header('Cache-Control', 'no-store');
      let accountId;
      try {
        accountId = await session.read(request.headers.authorization);
      } catch {
        return reply.code(503).send({ error: 'session_unavailable' });
      }
      if (!accountId) {
        return reply.header('WWW-Authenticate', 'Bearer').code(401).send({ error: 'unauthenticated' });
      }
      return { accountId };
    });
  }
  return app;
}
