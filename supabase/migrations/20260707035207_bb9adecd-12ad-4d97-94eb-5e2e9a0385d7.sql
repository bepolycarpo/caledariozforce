DROP POLICY IF EXISTS "Approved users can insert recipients" ON public.notification_recipients;
DROP POLICY IF EXISTS "Approved users can update recipients" ON public.notification_recipients;
DROP POLICY IF EXISTS "Approved users can delete recipients" ON public.notification_recipients;

CREATE POLICY "Admins can insert recipients" ON public.notification_recipients
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update recipients" ON public.notification_recipients
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete recipients" ON public.notification_recipients
  FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));