BEGIN;

CREATE ROLE udvoenie_account_service NOLOGIN NOBYPASSRLS;
GRANT USAGE ON SCHEMA udvoenie TO udvoenie_account_service;

CREATE TABLE udvoenie.revoked_session (
    issuer text NOT NULL,
    subject text NOT NULL,
    session_id text NOT NULL CHECK (length(session_id) BETWEEN 1 AND 255),
    revoked_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (issuer, subject, session_id),
    FOREIGN KEY (issuer, subject)
        REFERENCES udvoenie.identity(issuer, subject) ON DELETE CASCADE
);
ALTER TABLE udvoenie.revoked_session ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION udvoenie.active_account_id(token_issuer text, token_subject text, token_session text)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
AS $$
    SELECT udvoenie.lookup_account_id(token_issuer, token_subject)
    WHERE NOT EXISTS (
        SELECT 1 FROM udvoenie.revoked_session AS r
        WHERE r.issuer = token_issuer AND r.subject = token_subject AND r.session_id = token_session
    )
$$;

CREATE FUNCTION udvoenie.accept_privacy(
    token_issuer text, token_subject text, token_session text, requested_policy text, registration boolean
)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog
AS $$
DECLARE
    player_id uuid;
BEGIN
    IF NOT registration AND udvoenie.lookup_account_id(token_issuer, token_subject) IS NULL THEN
        RETURN NULL;
    END IF;
    -- Serialize provisioning and logout for the same verified identity.
    PERFORM pg_advisory_xact_lock(hashtextextended(jsonb_build_array(token_issuer, token_subject)::text, 0));
    IF EXISTS (
        SELECT 1 FROM udvoenie.revoked_session AS r
        WHERE r.issuer = token_issuer AND r.subject = token_subject AND r.session_id = token_session
    ) THEN
        RETURN NULL;
    END IF;
    PERFORM 1 FROM udvoenie.privacy_policy AS p
    WHERE p.version = requested_policy AND p.accepting_consent AND p.published_at <= now()
    FOR SHARE;
    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    player_id := udvoenie.lookup_account_id(token_issuer, token_subject);
    IF player_id IS NULL THEN
        IF NOT registration THEN
            RETURN NULL;
        END IF;
        INSERT INTO udvoenie.account DEFAULT VALUES RETURNING id INTO player_id;
        INSERT INTO udvoenie.identity (issuer, subject, account_id)
        VALUES (token_issuer, token_subject, player_id);
    END IF;

    INSERT INTO udvoenie.privacy_consent (account_id, policy_version)
    VALUES (player_id, requested_policy) ON CONFLICT DO NOTHING;
    RETURN player_id;
END
$$;

CREATE FUNCTION udvoenie.revoke_session(token_issuer text, token_subject text, token_session text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog
AS $$
BEGIN
    PERFORM pg_advisory_xact_lock(hashtextextended(jsonb_build_array(token_issuer, token_subject)::text, 0));
    INSERT INTO udvoenie.revoked_session (issuer, subject, session_id)
    SELECT i.issuer, i.subject, token_session FROM udvoenie.identity AS i
    WHERE i.issuer = token_issuer AND i.subject = token_subject
    ON CONFLICT DO NOTHING;
END
$$;

REVOKE ALL ON FUNCTION udvoenie.active_account_id(text, text, text),
    udvoenie.accept_privacy(text, text, text, text, boolean),
    udvoenie.revoke_session(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION udvoenie.active_account_id(text, text, text),
    udvoenie.accept_privacy(text, text, text, text, boolean),
    udvoenie.revoke_session(text, text, text) TO udvoenie_account_service;
COMMIT;
