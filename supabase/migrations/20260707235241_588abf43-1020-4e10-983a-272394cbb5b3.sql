
-- Push subscriptions per user (one row per browser/device)
CREATE TABLE public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO authenticated;
GRANT ALL ON public.push_subscriptions TO service_role;

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own push subscriptions"
  ON public.push_subscriptions FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX push_subscriptions_user_id_idx ON public.push_subscriptions(user_id);

-- Calendar sync state (single row) for bidirectional Google Calendar import
CREATE TABLE public.calendar_sync_state (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  sync_token TEXT,
  last_import_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.calendar_sync_state TO authenticated;
GRANT ALL ON public.calendar_sync_state TO service_role;

ALTER TABLE public.calendar_sync_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved users can view sync state"
  ON public.calendar_sync_state FOR SELECT
  TO authenticated
  USING (public.is_approved(auth.uid()));

INSERT INTO public.calendar_sync_state (id) VALUES (1) ON CONFLICT DO NOTHING;
