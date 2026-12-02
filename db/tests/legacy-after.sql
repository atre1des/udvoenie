BEGIN;
SET LOCAL ROLE udvoenie_account_service;
DO $$
BEGIN
    IF udvoenie.active_account_id('https://synthetic-legacy.example.invalid', 'legacy-player', 'legacy-session')
        IS DISTINCT FROM '00000000-0000-0000-0000-000000000201'::uuid THEN
        RAISE EXCEPTION 'Legacy account identity mapping did not survive the upgrade';
    END IF;
END
$$;
RESET ROLE;
SET LOCAL ROLE udvoenie_player;
SELECT set_config('udvoenie.account_id', '00000000-0000-0000-0000-000000000201', true);
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM udvoenie.game_day WHERE day_number = 7)
       OR NOT EXISTS (
         SELECT FROM udvoenie.privacy_consent
         WHERE policy_version = 'synthetic-legacy-v1' AND accepted_at = '2026-01-01T00:00:00Z'
       ) THEN
        RAISE EXCEPTION 'Legacy game ownership or consent did not survive the upgrade';
    END IF;
END
$$;
RESET ROLE;
DELETE FROM udvoenie.account WHERE id = '00000000-0000-0000-0000-000000000201';
DELETE FROM udvoenie.privacy_policy WHERE version = 'synthetic-legacy-v1';
COMMIT;
