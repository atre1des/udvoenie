BEGIN;
INSERT INTO udvoenie.account (id) VALUES ('00000000-0000-0000-0000-000000000201');
INSERT INTO udvoenie.identity (issuer, subject, account_id) VALUES
    ('https://synthetic-legacy.example.invalid', 'legacy-player', '00000000-0000-0000-0000-000000000201');
INSERT INTO udvoenie.privacy_policy (version, published_at, accepting_consent)
VALUES ('synthetic-legacy-v1', now(), false);
INSERT INTO udvoenie.privacy_consent (account_id, policy_version, accepted_at)
VALUES ('00000000-0000-0000-0000-000000000201', 'synthetic-legacy-v1', '2026-01-01T00:00:00Z');
INSERT INTO udvoenie.game_run (id, account_id)
VALUES ('00000000-0000-0000-0000-000000000202', '00000000-0000-0000-0000-000000000201');
INSERT INTO udvoenie.game_day VALUES
    ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000202', 7);
COMMIT;
