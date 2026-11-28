import Fastify from 'fastify';
import { healthBody, healthPath, healthSchema } from '../shared/health.ts';

export function buildApi() {
  const app = Fastify();
  app.get(healthPath, { schema: { response: { 200: healthSchema } } }, async () => healthBody);
  return app;
}
