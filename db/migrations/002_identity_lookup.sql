BEGIN;

CREATE ROLE udvoenie_identity_reader NOLOGIN NOBYPASSRLS;
GRANT USAGE ON SCHEMA udvoenie TO udvoenie_identity_reader;

CREATE FUNCTION udvoenie.lookup_account_id(verified_issuer text, verified_subject text)
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog
AS $$
    SELECT i.account_id
    FROM udvoenie.identity AS i
    WHERE i.issuer = verified_issuer AND i.subject = verified_subject
$$;

REVOKE ALL ON FUNCTION udvoenie.lookup_account_id(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION udvoenie.lookup_account_id(text, text) TO udvoenie_identity_reader;

COMMIT;
