DROP POLICY IF EXISTS "Approved users can view recipients" ON public.notification_recipients;
CREATE POLICY "Admins can view recipients" ON public.notification_recipients
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));