
CREATE POLICY "Approved users read approved profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (approved = true AND public.is_approved(auth.uid()));
