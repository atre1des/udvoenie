import fastifyStatic from '@fastify/static';
import { resolve } from 'node:path';
import { firebaseSession } from './firebase-session.ts';
import { buildApi } from './app.ts';
import { apiConfig } from './config.ts';
import { configuredSession } from './session-config.ts';

try {
  const config = apiConfig(process.env);
  const app = buildApi(firebaseSession(process.env) ?? configuredSession(process.env));
  if (process.env.UDVOENIE_SERVE_STAGE === 'true') {
    await app.register(fastifyStatic, {
      root: resolve(import.meta.dirname, '../dist'),
      maxAge: 0,
    });
  }
  await app.listen(config);
  console.log('Udvoenie API listening on port ' + config.port);
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => { void app.close(); });
  }
} catch (error) {
  const message = error instanceof Error && /^Set UDVOENIE_(API|AUTH|FIREBASE)_/.test(error.message)
    ? error.message
    : 'The API could not bind to the configured host and port.';
  console.error(message);
  process.exitCode = 1;
}
