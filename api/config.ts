export function apiConfig(env: NodeJS.ProcessEnv) {
  const port = Number(env.UDVOENIE_API_PORT ?? env.PORT ?? '3001');
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Set UDVOENIE_API_PORT to an integer from 1 to 65535.');
  }

  const host = env.UDVOENIE_API_HOST ?? '127.0.0.1';
  if (!host.trim() || /\s/.test(host)) {
    throw new Error('Set UDVOENIE_API_HOST to a valid hostname or IP address.');
  }

  return { host, port };
}
