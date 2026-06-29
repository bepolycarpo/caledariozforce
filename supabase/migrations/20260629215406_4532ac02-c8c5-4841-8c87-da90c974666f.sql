
-- 1. Profiles: restrict SELECT (self or admin only)
DROP POLICY IF EXISTS "Profiles readable by authenticated" ON public.profiles;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- 2. Profiles: prevent self-approval. Replace user self-update with column-restricted version.
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
-- Column-level: users can only update display_name on their own row
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT SELECT, INSERT ON public.profiles TO authenticated;
GRANT UPDATE (display_name) ON public.profiles TO authenticated;
GRANT UPDATE ON public.profiles TO service_role;
CREATE POLICY "Users update own display_name" ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- 3. Storage bucket post-covers: lock policies to authenticated users
DROP POLICY IF EXISTS "post-covers public read" ON storage.objects;
DROP POLICY IF EXISTS "post-covers public insert" ON storage.objects;
DROP POLICY IF EXISTS "post-covers public update" ON storage.objects;
DROP POLICY IF EXISTS "post-covers public delete" ON storage.objects;
DROP POLICY IF EXISTS "Public read post-covers" ON storage.objects;
DROP POLICY IF EXISTS "Public insert post-covers" ON storage.objects;
DROP POLICY IF EXISTS "Public update post-covers" ON storage.objects;
DROP POLICY IF EXISTS "Public delete post-covers" ON storage.objects;

DO $$
DECLARE pol record;
BEGIN
  FOR pol IN
    SELECT policyname FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND qual LIKE '%post-covers%' OR with_check LIKE '%post-covers%'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', pol.policyname);
  END LOOP;
END $$;

CREATE POLICY "post-covers approved read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'post-covers' AND public.is_approved(auth.uid()));
CREATE POLICY "post-covers approved insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'post-covers' AND public.is_approved(auth.uid()));
CREATE POLICY "post-covers approved update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'post-covers' AND public.is_approved(auth.uid()))
  WITH CHECK (bucket_id = 'post-covers' AND public.is_approved(auth.uid()));
CREATE POLICY "post-covers approved delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'post-covers' AND public.is_approved(auth.uid()));

-- 4. SECURITY DEFINER functions: revoke execute from PUBLIC/anon
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.is_approved(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_approved(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_post_history() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;
