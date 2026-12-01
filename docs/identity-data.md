# Stage 2 identity and ownership foundation

The migration establishes account ownership, policy-versioned consent and minimal run/day keys. It stores no journal text, credentials, email addresses or tokens. The current PWA still uses local browser storage. Existing prototype entries have no automatic import path.

## Access and identity

| Actor | Access |
|---|---|
| Anonymous | No access to account, consent or game rows. |
| Authenticated player | Read their own account, consent, runs and days. Insert their own consent for the currently accepted, published policy. The database supplies the consent timestamp. |
| Identity provisioning service | Future narrow service responsible for verified issuer/subject lookup and transactional account creation. The migration owner is used for synthetic fixture setup. |
| Migration and maintenance role | Schema and lifecycle access. Keep this trust boundary separate from player traffic and browser access. |

Identity is keyed by the issuer and stable subject validated by the server. Do not infer shared ownership from matching email addresses. A future account-link flow must require deliberate authentication and handle Apple's private relay addresses. Require signed provider credentials, issuer and audience checks, expiration handling, secure OAuth redirect validation, and callback state and nonce checks where applicable.

The database role `udvoenie_player` has no login and never goes to a browser. A future restricted API connection uses a transaction and a bound parameter to set `udvoenie.account_id` locally after resolving a verified identity. The server must not accept an account ID from a client as proof of ownership. The transaction ends before returning the connection to the pool. Credentials capable of executing arbitrary SQL as that role could set the context, so keep them server-side and use parameterized SQL. Use a separate migration owner. Grant the runtime membership only after the API authentication design is verified.

Consent is a separate explicit acceptance of the current policy version, never inferred from signing in. Policy text, its publication and acceptance state are controlled administratively. Consent rows cannot be updated or deleted by the player role. The future deletion service owns account lifecycle requests. The composite foreign key keeps a day attached to its owner's run, and the primary key prevents duplicate day records. Changing game state is deferred until the Stage 4 API enforces progression.

## Verify a session

The optional `GET /session` endpoint validates a bearer JWT using a configured issuer, API-specific audience, and trusted HTTPS JWKS. It accepts RS256 or ES256 tokens with an expiry and subject. Use a provider configuration that issues a distinct audience for API access. Configure all four `UDVOENIE_AUTH_*` values in `.env.example` together. Use TLS for remote database connections and set an appropriate certificate verification policy.

The API maps a verified issuer and subject to an existing account through a parameterized lookup. Provision a dedicated server-side database login with membership in `udvoenie_identity_reader` and only the connection privileges it needs. This role can run the exact lookup and cannot list identity rows. Player traffic must not use the migration owner's credentials. Responses are never cacheable. Without configuration, the API starts with only the health endpoint.

This endpoint verifies existing access tokens. Issuance, signup, verification and recovery, identity linking, refresh, and immediate revocation still need a provider integration. Treat bearer tokens as valid only within their configured lifetime and design a provider-backed revocation check before releasing session flows.

## Local verification

Use the disposable development database from `compose.yaml`. Apply each migration once to a fresh environment using a role authorized to create roles and schemas. PostgreSQL roles are cluster-scoped, so use separate development, staging and production clusters or explicitly coordinate role provisioning. Both migrations are transactional. An already applied version should be tracked by the migration system rather than replayed. Use a reviewed forward migration after records exist.

From a POSIX shell:

```sh
docker compose up -d --wait postgres
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U udvoenie -d udvoenie < db/migrations/001_identity_ownership.sql
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U udvoenie -d udvoenie < db/migrations/002_identity_lookup.sql
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U udvoenie -d udvoenie < db/tests/ownership.sql
```

From Windows PowerShell, pipe `Get-Content -Raw <path>` for each SQL file in the order shown above to the same `docker compose exec` command. Test fixtures are rolled back. Use `docker compose down` to stop the local database and keep its volume.

## Remaining release gates

Kazakhstan is the confirmed pilot market. Evaluate Kazakhstan-hosted PostgreSQL and identity as the default for real accounts. Article 12 of the personal-data law addresses domestic storage, and Article 16 governs cross-border transfers. The privacy owner should review identity providers, backup and log locations, and transfers involving Google, Apple, Claude, and any speech service. Standard hosted Supabase has no listed Kazakhstan region. Keep provider selection open, with in-country self-hosted identity as a candidate. [Kazakhstan personal-data law](https://old.adilet.zan.kz/rus/docs/Z1300000094) · [Supabase regions](https://supabase.com/docs/guides/platform/regions)

Choose and configure the identity provider after confirming the processing terms. Implement and verify email/password registration, verification and recovery, Google and Apple callbacks, sign-out and session revocation in staging. Add registration and settings screens, approved consent wording, and account switching that clears private browser state. Use two real test accounts for API and UI checks before collecting journal entries. Verify full account and vendor deletion under the approved retention policy in Stage 6.
