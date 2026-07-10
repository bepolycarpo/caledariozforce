
-- alert_templates
CREATE TABLE public.alert_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  priority text NOT NULL DEFAULT 'normal',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.alert_templates TO authenticated;
GRANT ALL ON public.alert_templates TO service_role;
ALTER TABLE public.alert_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage alert templates" ON public.alert_templates
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE TRIGGER trg_alert_templates_updated
  BEFORE UPDATE ON public.alert_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- alert_automations
CREATE TABLE public.alert_automations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  trigger_type text NOT NULL DEFAULT 'custom',
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.alert_automations TO authenticated;
GRANT ALL ON public.alert_automations TO service_role;
ALTER TABLE public.alert_automations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage alert automations" ON public.alert_automations
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE TRIGGER trg_alert_automations_updated
  BEFORE UPDATE ON public.alert_automations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- alert_history
CREATE TABLE public.alert_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  kind text NOT NULL DEFAULT 'manual',
  title text NOT NULL,
  message text NOT NULL,
  priority text NOT NULL DEFAULT 'normal',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.alert_history TO authenticated;
GRANT ALL ON public.alert_history TO service_role;
ALTER TABLE public.alert_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read alert history" ON public.alert_history
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins insert alert history" ON public.alert_history
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins delete alert history" ON public.alert_history
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));
