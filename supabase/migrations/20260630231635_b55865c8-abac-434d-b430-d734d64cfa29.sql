
CREATE TABLE public.notification_recipients (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notification_recipients TO authenticated;
GRANT ALL ON public.notification_recipients TO service_role;
ALTER TABLE public.notification_recipients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Approved users can view recipients" ON public.notification_recipients
  FOR SELECT TO authenticated USING (public.is_approved(auth.uid()));
CREATE POLICY "Approved users can insert recipients" ON public.notification_recipients
  FOR INSERT TO authenticated WITH CHECK (public.is_approved(auth.uid()));
CREATE POLICY "Approved users can update recipients" ON public.notification_recipients
  FOR UPDATE TO authenticated USING (public.is_approved(auth.uid())) WITH CHECK (public.is_approved(auth.uid()));
CREATE POLICY "Approved users can delete recipients" ON public.notification_recipients
  FOR DELETE TO authenticated USING (public.is_approved(auth.uid()));
CREATE TRIGGER notification_recipients_updated_at
  BEFORE UPDATE ON public.notification_recipients
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- seed with current hardcoded recipients
INSERT INTO public.notification_recipients (email, name) VALUES
  ('zteamzforce@gmail.com', 'ZTeam ZForce'),
  ('contatozforce@gmail.com', 'Contato ZForce'),
  ('polycarpo.breno@gmail.com', 'Breno Polycarpo')
ON CONFLICT (email) DO NOTHING;
