
DROP POLICY IF EXISTS "Authenticated users can view daily items" ON public.daily_items;
DROP POLICY IF EXISTS "Authenticated users can insert daily items" ON public.daily_items;
DROP POLICY IF EXISTS "Authenticated users can update daily items" ON public.daily_items;
DROP POLICY IF EXISTS "Authenticated users can delete daily items" ON public.daily_items;

CREATE POLICY "Approved users can view daily items" ON public.daily_items
  FOR SELECT TO authenticated USING (public.is_approved(auth.uid()));
CREATE POLICY "Approved users can insert daily items" ON public.daily_items
  FOR INSERT TO authenticated WITH CHECK (public.is_approved(auth.uid()));
CREATE POLICY "Approved users can update daily items" ON public.daily_items
  FOR UPDATE TO authenticated USING (public.is_approved(auth.uid())) WITH CHECK (public.is_approved(auth.uid()));
CREATE POLICY "Approved users can delete daily items" ON public.daily_items
  FOR DELETE TO authenticated USING (public.is_approved(auth.uid()));

DROP POLICY IF EXISTS "avatars_read_authenticated" ON storage.objects;
CREATE POLICY "avatars_read_approved" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'avatars' AND public.is_approved(auth.uid()));
