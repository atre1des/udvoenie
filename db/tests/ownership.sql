\set ON_ERROR_STOP on

BEGIN;
INSERT INTO udvoenie.account (id) VALUES
    ('00000000-0000-0000-0000-000000000001'),
    ('00000000-0000-0000-0000-000000000002');
INSERT INTO udvoenie.identity (issuer, subject, account_id) VALUES
    ('https://identity.example.invalid', 'test-a', '00000000-0000-0000-0000-000000000001'),
    ('https://identity.example.invalid', 'test-b', '00000000-0000-0000-0000-000000000002');
INSERT INTO udvoenie.privacy_policy (version, published_at, accepting_consent) VALUES
    ('test-v1', now(), false), ('test-v2', now(), true);
INSERT INTO udvoenie.game_run (id, account_id) VALUES
    ('00000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000001'),
    ('00000000-0000-0000-0000-000000000102', '00000000-0000-0000-0000-000000000002');
INSERT INTO udvoenie.game_day VALUES
    ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000101', 1),
    ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000102', 30);

DO $$
BEGIN
    BEGIN
        INSERT INTO udvoenie.game_day VALUES
          ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000102', 2);
        RAISE EXCEPTION 'Cross-account run accepted';
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
    BEGIN
        INSERT INTO udvoenie.game_day VALUES
          ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000101', 31);
        RAISE EXCEPTION 'Out-of-range day accepted';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    BEGIN
        INSERT INTO udvoenie.identity (issuer, subject, account_id) VALUES
          ('https://identity.example.invalid', 'test-a', '00000000-0000-0000-0000-000000000002');
        RAISE EXCEPTION 'Duplicate provider identity accepted';
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
END
$$;

SET LOCAL ROLE udvoenie_player;
DO $$
BEGIN
    IF EXISTS (SELECT FROM udvoenie.account) OR EXISTS (SELECT FROM udvoenie.game_day) THEN
        RAISE EXCEPTION 'Unauthenticated session sees player records';
    END IF;
END
$$;

SELECT set_config('udvoenie.account_id', '00000000-0000-0000-0000-000000000001', true);
DO $$
BEGIN
    IF (SELECT count(*) FROM udvoenie.account) <> 1
       OR (SELECT count(*) FROM udvoenie.game_run) <> 1
       OR (SELECT array_agg(day_number) FROM udvoenie.game_day) IS DISTINCT FROM ARRAY[1]::smallint[] THEN
        RAISE EXCEPTION 'Account A does not see only its own records';
    END IF;
    BEGIN
        PERFORM 1 FROM udvoenie.identity;
        RAISE EXCEPTION 'Player can read private identity mapping';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    BEGIN
        INSERT INTO udvoenie.privacy_consent (account_id, policy_version)
        VALUES ('00000000-0000-0000-0000-000000000002', 'test-v2');
        RAISE EXCEPTION 'Accepted consent on behalf of another account';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    BEGIN
        INSERT INTO udvoenie.privacy_consent (account_id, policy_version)
        VALUES ('00000000-0000-0000-0000-000000000001', 'test-v1');
        RAISE EXCEPTION 'Accepted consent on retired policy';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    BEGIN
        INSERT INTO udvoenie.privacy_consent (account_id, policy_version, accepted_at)
        VALUES ('00000000-0000-0000-0000-000000000001', 'test-v2', '2000-01-01');
        RAISE EXCEPTION 'Accepted client-supplied consent timestamp';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    INSERT INTO udvoenie.privacy_consent (account_id, policy_version)
    VALUES ('00000000-0000-0000-0000-000000000001', 'test-v2');
    BEGIN
        DELETE FROM udvoenie.privacy_consent;
        RAISE EXCEPTION 'Player role can directly delete consent evidence';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
END
$$;

SELECT set_config('udvoenie.account_id', '00000000-0000-0000-0000-000000000002', true);
DO $$
BEGIN
    IF (SELECT count(*) FROM udvoenie.account) <> 1
       OR (SELECT count(*) FROM udvoenie.game_run) <> 1
       OR (SELECT array_agg(day_number) FROM udvoenie.game_day) IS DISTINCT FROM ARRAY[30]::smallint[]
       OR EXISTS (SELECT FROM udvoenie.privacy_consent) THEN
        RAISE EXCEPTION 'Account B sees another account or cannot see its own day';
    END IF;
END
$$;
ROLLBACK;

BEGIN;
SET LOCAL ROLE udvoenie_player;
DO $$
BEGIN
    IF udvoenie.current_account_id() IS NOT NULL THEN
        RAISE EXCEPTION 'Account context leaked into a subsequent transaction';
    END IF;
END
$$;
ROLLBACK;

BEGIN;
INSERT INTO udvoenie.account (id) VALUES ('00000000-0000-0000-0000-000000000001');
INSERT INTO udvoenie.identity (issuer, subject, account_id) VALUES
    ('https://identity.example.invalid', 'lookup-test', '00000000-0000-0000-0000-000000000001');
SET LOCAL ROLE udvoenie_identity_reader;
DO $$
BEGIN
    IF udvoenie.lookup_account_id('https://identity.example.invalid', 'lookup-test')
        IS DISTINCT FROM '00000000-0000-0000-0000-000000000001'::uuid
       OR udvoenie.lookup_account_id('https://other.example.invalid', 'lookup-test') IS NOT NULL THEN
        RAISE EXCEPTION 'Issuer and subject lookup failed';
    END IF;
    BEGIN
        PERFORM 1 FROM udvoenie.identity;
        RAISE EXCEPTION 'Lookup role can enumerate identities';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
END
$$;
RESET ROLE;
SET LOCAL ROLE udvoenie_player;
DO $$
BEGIN
    BEGIN
        PERFORM udvoenie.lookup_account_id('https://identity.example.invalid', 'lookup-test');
        RAISE EXCEPTION 'Player role can resolve identities';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
END
$$;
ROLLBACK;
