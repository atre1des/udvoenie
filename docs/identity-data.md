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

The API validates signed bearer access tokens against a configured issuer, API-specific audience, and trusted HTTPS JWKS. It accepts RS256 or ES256 tokens with an expiry, subject, and stable session identifier (`sid`). The broker must keep `sid` stable across refreshes and issue a new one for a new login. Registration also requires the signed boolean `email_verified` claim. Set all four `UDVOENIE_AUTH_*` values in `.env.example`. Use TLS and certificate verification for remote database connections.

| Endpoint | Behavior |
|---|---|
| `GET /session` | Return the active account resolved from the signed identity and session. Unmapped and revoked sessions return 401. |
| `POST /registration` | Require a verified identity and explicit `{"policyVersion":"…","accepted":true}`. Create or recover the issuer/subject mapping and record consent in one transaction. Reject stale versions. Concurrent duplicate requests resolve to the same account. |
| `POST /consent` | Record explicit acceptance of an updated published policy for an existing active account. |
| `POST /logout` | Persist a revocation for the signed session. Repetition is safe. Further requests using that session are rejected even if the JWT signature and expiry are still valid. |

Provide a dedicated API database login with membership in `udvoenie_account_service` and connection privileges. This role executes only the account lifecycle functions and has no direct table access. The earlier `udvoenie_identity_reader` lookup grant stays available for separate internal tooling. The configured API uses the revocation-aware path. Without configuration, the API starts with only the health endpoint.

The browser integration must keep credentials and account-specific state isolated, call application logout, clear local session state, then end the provider session or revoke its refresh grant as supported. Revocation applies to subsequent app requests using a revoked `sid`; it cannot cancel work that already passed authorization or independently revoke upstream OAuth grants. Provider-initiated revocation and cross-device logout still need live integration testing. Enrollment must be restricted by the staging broker's invitation policy before enabling registration for the closed pilot.

## Local verification

Use the disposable development database from `compose.yaml`. Apply each migration once to a fresh environment using a role authorized to create roles and schemas. PostgreSQL roles are cluster-scoped, so use separate development, staging and production clusters or explicitly coordinate role provisioning. The migrations are transactional. An already applied version should be tracked by the migration system rather than replayed. Use a reviewed forward migration after records exist.

From a POSIX shell:

```sh
docker compose up -d --wait postgres
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U udvoenie -d udvoenie < db/migrations/001_identity_ownership.sql
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U udvoenie -d udvoenie < db/migrations/002_identity_lookup.sql
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U udvoenie -d udvoenie < db/migrations/003_account_lifecycle.sql
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U udvoenie -d udvoenie < db/tests/ownership.sql
```

From Windows PowerShell, pipe `Get-Content -Raw <path>` for each SQL file in the order shown above to the same `docker compose exec` command. Test fixtures are rolled back. Use `docker compose down` to stop the local database and keep its volume.

The database CI matrix tests a fresh install and an upgrade with existing synthetic identity, consent and game rows. For the upgrade, apply migrations 001 and 002, apply `db/tests/legacy-before.sql`, apply migration 003, and then run `db/tests/legacy-after.sql` before the ownership suite. Run the signed-request integration test with `node --test api/integration/account.test.ts` and `UDVOENIE_TEST_DATABASE_URL` pointed at a disposable, migrated synthetic database. The integration test writes fixtures. Use a fresh test database for each run.

## Remaining release gates

Kazakhstan is the confirmed pilot market. Evaluate Kazakhstan-hosted PostgreSQL and identity as the default for real accounts. Article 12 of the personal-data law addresses domestic storage, and Article 16 governs cross-border transfers. The privacy owner should review identity providers, backup and log locations, and transfers involving Google, Apple, Claude, and any speech service. Standard hosted Supabase has no listed Kazakhstan region. Keep provider selection open, with in-country self-hosted identity as a candidate. [Kazakhstan personal-data law](https://old.adilet.zan.kz/rus/docs/Z1300000094) · [Supabase regions](https://supabase.com/docs/guides/platform/regions)

Choose and configure the identity provider after confirming the processing terms. Implement and verify email/password registration, verification and recovery, Google and Apple callbacks, sign-out and session revocation in staging. Add registration and settings screens, approved consent wording, and account switching that clears private browser state. Use two real test accounts for API and UI checks before collecting journal entries. Verify full account and vendor deletion under the approved retention policy in Stage 6.
