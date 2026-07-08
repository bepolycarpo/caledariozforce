CREATE POLICY "Approved view contact photos"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'contact-photos' AND public.is_approved(auth.uid()));

CREATE POLICY "Approved upload contact photos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'contact-photos' AND public.is_approved(auth.uid()));

CREATE POLICY "Approved update contact photos"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'contact-photos' AND public.is_approved(auth.uid()));

CREATE POLICY "Approved delete contact photos"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'contact-photos' AND public.is_approved(auth.uid()));