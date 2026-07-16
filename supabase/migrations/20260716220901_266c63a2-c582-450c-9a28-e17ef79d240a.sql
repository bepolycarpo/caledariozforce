
-- 1) Lock down conversation_participants INSERT: only via SECURITY DEFINER RPC.
DROP POLICY IF EXISTS "Approved users can add participants" ON public.conversation_participants;
CREATE POLICY "No direct participant inserts"
  ON public.conversation_participants
  FOR INSERT
  TO authenticated
  WITH CHECK (false);

-- 2) Revoke EXECUTE from anon/public on all SECURITY DEFINER functions in public schema.
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT n.nspname AS schema, p.proname AS name,
           pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prosecdef = true
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %I.%I(%s) FROM anon, PUBLIC;', r.schema, r.name, r.args);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %I.%I(%s) TO authenticated, service_role;', r.schema, r.name, r.args);
  END LOOP;
END $$;
