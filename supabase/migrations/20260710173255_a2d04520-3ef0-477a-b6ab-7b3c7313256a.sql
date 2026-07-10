
ALTER TABLE public.alert_automations
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS trigger_offset_minutes integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS audience_type text NOT NULL DEFAULT 'all',
  ADD COLUMN IF NOT EXISTS audience_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS template_id uuid REFERENCES public.alert_templates(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS channels text[] NOT NULL DEFAULT ARRAY['history']::text[],
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS last_run_at timestamptz;

CREATE TABLE IF NOT EXISTS public.alert_automation_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  automation_id uuid NOT NULL REFERENCES public.alert_automations(id) ON DELETE CASCADE,
  related_item_type text,
  related_item_id text,
  target_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  generated_title text,
  generated_message text NOT NULL,
  channel text NOT NULL DEFAULT 'history',
  status text NOT NULL DEFAULT 'gerado',
  error_message text,
  is_test boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.alert_automation_runs TO authenticated;
GRANT ALL ON public.alert_automation_runs TO service_role;

ALTER TABLE public.alert_automation_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read runs" ON public.alert_automation_runs;
DROP POLICY IF EXISTS "Admins write runs" ON public.alert_automation_runs;
DROP POLICY IF EXISTS "Admins delete runs" ON public.alert_automation_runs;

CREATE POLICY "Admins read runs" ON public.alert_automation_runs
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins write runs" ON public.alert_automation_runs
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins delete runs" ON public.alert_automation_runs
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX IF NOT EXISTS idx_runs_automation
  ON public.alert_automation_runs(automation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_runs_dedup
  ON public.alert_automation_runs(automation_id, related_item_id, target_user_id)
  WHERE is_test = false;
