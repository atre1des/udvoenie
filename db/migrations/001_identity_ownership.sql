BEGIN;

CREATE ROLE udvoenie_player NOLOGIN NOBYPASSRLS;
CREATE SCHEMA udvoenie;
REVOKE ALL ON SCHEMA udvoenie FROM PUBLIC;
GRANT USAGE ON SCHEMA udvoenie TO udvoenie_player;

CREATE TABLE udvoenie.account (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE udvoenie.identity (
    issuer text NOT NULL CHECK (length(issuer) BETWEEN 1 AND 2048),
    subject text NOT NULL CHECK (length(subject) BETWEEN 1 AND 255),
    account_id uuid NOT NULL REFERENCES udvoenie.account(id) ON DELETE CASCADE,
    PRIMARY KEY (issuer, subject)
);
CREATE INDEX identity_account_idx ON udvoenie.identity (account_id);

CREATE TABLE udvoenie.privacy_policy (
    version text PRIMARY KEY CHECK (length(version) BETWEEN 1 AND 100),
    published_at timestamptz NOT NULL,
    accepting_consent boolean NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX privacy_policy_one_accepting_idx
    ON udvoenie.privacy_policy (accepting_consent) WHERE accepting_consent;

CREATE TABLE udvoenie.privacy_consent (
    account_id uuid NOT NULL REFERENCES udvoenie.account(id) ON DELETE CASCADE,
    policy_version text NOT NULL REFERENCES udvoenie.privacy_policy(version),
    accepted_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (account_id, policy_version)
);

CREATE TABLE udvoenie.game_run (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id uuid NOT NULL REFERENCES udvoenie.account(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (account_id, id)
);

CREATE TABLE udvoenie.game_day (
    account_id uuid NOT NULL,
    run_id uuid NOT NULL,
    day_number smallint NOT NULL CHECK (day_number BETWEEN 1 AND 30),
    PRIMARY KEY (account_id, run_id, day_number),
    FOREIGN KEY (account_id, run_id)
        REFERENCES udvoenie.game_run(account_id, id) ON DELETE CASCADE
);

-- Only trusted application code sets this value, after resolving a verified identity.
-- Limit the setting to one database transaction before returning the connection to the pool.
CREATE FUNCTION udvoenie.current_account_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY INVOKER
AS $$
    SELECT NULLIF(current_setting('udvoenie.account_id', true), '')::uuid
$$;

REVOKE ALL ON FUNCTION udvoenie.current_account_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION udvoenie.current_account_id() TO udvoenie_player;

ALTER TABLE udvoenie.account ENABLE ROW LEVEL SECURITY;
ALTER TABLE udvoenie.identity ENABLE ROW LEVEL SECURITY;
ALTER TABLE udvoenie.privacy_consent ENABLE ROW LEVEL SECURITY;
ALTER TABLE udvoenie.game_run ENABLE ROW LEVEL SECURITY;
ALTER TABLE udvoenie.game_day ENABLE ROW LEVEL SECURITY;

CREATE POLICY account_self_select ON udvoenie.account FOR SELECT TO udvoenie_player
    USING (id = udvoenie.current_account_id());
CREATE POLICY consent_self_select ON udvoenie.privacy_consent FOR SELECT TO udvoenie_player
    USING (account_id = udvoenie.current_account_id());
CREATE POLICY consent_accept_current ON udvoenie.privacy_consent FOR INSERT TO udvoenie_player
    WITH CHECK (
        account_id = udvoenie.current_account_id()
        AND EXISTS (
            SELECT 1 FROM udvoenie.privacy_policy p
            WHERE p.version = policy_version AND p.accepting_consent
              AND p.published_at <= now()
        )
    );
CREATE POLICY run_self_select ON udvoenie.game_run FOR SELECT TO udvoenie_player
    USING (account_id = udvoenie.current_account_id());
CREATE POLICY day_self_select ON udvoenie.game_day FOR SELECT TO udvoenie_player
    USING (account_id = udvoenie.current_account_id());

GRANT SELECT ON udvoenie.account, udvoenie.privacy_policy,
    udvoenie.privacy_consent, udvoenie.game_run, udvoenie.game_day TO udvoenie_player;
GRANT INSERT (account_id, policy_version) ON udvoenie.privacy_consent TO udvoenie_player;

COMMIT;
