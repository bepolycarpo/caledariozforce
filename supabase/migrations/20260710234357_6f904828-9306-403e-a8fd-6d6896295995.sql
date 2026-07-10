
-- =========================================
-- alert_whatsapp_settings
-- =========================================
CREATE TABLE public.alert_whatsapp_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  channel_name TEXT NOT NULL DEFAULT 'WhatsApp ZFORCE',
  phone_number_label TEXT,
  phone_number_id TEXT,
  business_account_id TEXT,
  status TEXT NOT NULL DEFAULT 'not_configured'
    CHECK (status IN ('not_configured','configured','testing','active','error')),
  default_recipient_type TEXT NOT NULL DEFAULT 'test'
    CHECK (default_recipient_type IN ('test','admins','owners','group','custom')),
  default_group_name TEXT,
  is_active BOOLEAN NOT NULL DEFAULT false,
  test_phone_number TEXT,
  simulation_mode BOOLEAN NOT NULL DEFAULT true,
  last_test_at TIMESTAMPTZ,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.alert_whatsapp_settings TO authenticated;
GRANT ALL ON public.alert_whatsapp_settings TO service_role;

ALTER TABLE public.alert_whatsapp_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins read whatsapp settings"
  ON public.alert_whatsapp_settings FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins insert whatsapp settings"
  ON public.alert_whatsapp_settings FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins update whatsapp settings"
  ON public.alert_whatsapp_settings FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins delete whatsapp settings"
  ON public.alert_whatsapp_settings FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_alert_whatsapp_settings_updated
  BEFORE UPDATE ON public.alert_whatsapp_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed a single default settings row (singleton)
INSERT INTO public.alert_whatsapp_settings (channel_name, status, is_active, simulation_mode)
VALUES ('WhatsApp ZFORCE', 'not_configured', false, true);

-- =========================================
-- alert_whatsapp_logs
-- =========================================
CREATE TABLE public.alert_whatsapp_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  alert_id UUID,
  automation_run_id UUID,
  recipient_phone TEXT,
  recipient_name TEXT,
  message_body TEXT NOT NULL,
  status TEXT NOT NULL
    CHECK (status IN ('simulated','sent','error','invalid_number','channel_disabled','token_missing','api_failure','auth_error')),
  provider_message_id TEXT,
  error_message TEXT,
  is_test BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.alert_whatsapp_logs TO authenticated;
GRANT ALL ON public.alert_whatsapp_logs TO service_role;

ALTER TABLE public.alert_whatsapp_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins read whatsapp logs"
  ON public.alert_whatsapp_logs FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX idx_alert_whatsapp_logs_created_at ON public.alert_whatsapp_logs (created_at DESC);
