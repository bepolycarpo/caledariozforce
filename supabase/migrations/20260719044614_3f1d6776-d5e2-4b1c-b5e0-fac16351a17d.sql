REVOKE INSERT, UPDATE, DELETE ON public.posts_status_backup FROM anon, authenticated, PUBLIC;
GRANT ALL ON public.posts_status_backup TO service_role;
CREATE POLICY "Deny writes to status backup" ON public.posts_status_backup AS RESTRICTIVE FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);