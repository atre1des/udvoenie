# Удвоение Stage 1 architecture

Stage 1 makes the existing PWA reproducible and provides a separate API entry point. Vite builds the existing interface from `public/` into `dist/`. React and TypeScript UI components enter with the design shell. This stage reuses the existing game and service worker without maintaining a second UI.

| Location | Responsibility |
|---|---|
| `public/` | Existing prototype. `npm start` continues to serve these files without requiring the API. |
| `vite.config.ts` | Builds the PWA and preserves the asset names required by the service worker. |
| `api/` | Fastify server and validated startup configuration. `GET /health` reports HTTP process availability as `{"status":"ok"}`. |
| `shared/` | Runtime data contracts used by server, tests, and the smoke client. |
| `compose.yaml` | Optional local PostgreSQL bound to localhost. No player data is collected at this stage. |
| `.github/workflows/ci.yml` | PR and main-branch verification on Linux and Windows. No deployment job. |

The production design uses a static PWA and an API routed through the same application origin where practical. Keep process liveness separate from future database and provider readiness. An environment-specific ingress will route the public health URL to the API. No client code needs a privileged configuration value.

Local development uses synthetic fixtures and an optional database running on loopback. Staging will have a separate origin, database, and test credentials. Production will have separate credentials, TLS, and monitored infrastructure. Store runtime configuration with its environment. Keep local overrides ignored. The API and health smoke target can be exercised locally without selecting a hosted database or creating a staging project.

For a staging URL that routes to the API, use `npm run smoke:api -- https://your-staging-origin`. This command checks only the exact public response. Verify gameplay and integrations separately.

The existing private prototype deploy is independent of this branch. If Stage 1 is merged and causes a regression, revert the Stage 1 code commit through a PR and redeploy the last verified build through the intended host. No database schema or data migration is part of Stage 1.
