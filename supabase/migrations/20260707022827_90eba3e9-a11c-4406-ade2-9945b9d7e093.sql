DO $$
DECLARE tbl record;
BEGIN
  FOR tbl IN SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind='r' AND n.nspname='public'
  LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', tbl.relname);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', tbl.relname);
  END LOOP;
END $$;

-- Publicly readable / anon-accessible tables (policies allow anon or are token-based)
GRANT SELECT ON public.profiles TO anon;
GRANT SELECT, UPDATE ON public.email_unsubscribe_tokens TO anon;
GRANT SELECT, INSERT, UPDATE ON public.suppressed_emails TO anon;