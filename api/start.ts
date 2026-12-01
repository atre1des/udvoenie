import { buildApi } from './app.ts';
import { apiConfig } from './config.ts';
import { configuredSession } from './session-config.ts';

try {
  const config = apiConfig(process.env);
  const app = buildApi(configuredSession(process.env));
  await app.listen(config);
  console.log('Udvoenie API listening on port ' + config.port);
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => { void app.close(); });
  }
} catch (error) {
  const message = error instanceof Error && /^Set UDVOENIE_(API|AUTH)_/.test(error.message)
    ? error.message
    : 'The API could not bind to the configured host and port.';
  console.error(message);
  process.exitCode = 1;
}
