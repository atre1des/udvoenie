import { buildApi } from './app.ts';
import { apiConfig } from './config.ts';

try {
  const config = apiConfig(process.env);
  const app = buildApi();
  await app.listen(config);
  console.log('Udvoenie API listening on port ' + config.port);
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => { void app.close(); });
  }
} catch (error) {
  const message = error instanceof Error && error.message.startsWith('Set UDVOENIE_API_')
    ? error.message
    : 'The API could not bind to the configured host and port.';
  console.error(message);
  process.exitCode = 1;
}
