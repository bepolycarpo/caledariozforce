
CREATE TABLE public.app_announcements (
  id text PRIMARY KEY,
  message text NOT NULL DEFAULT '',
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.app_announcements TO authenticated;
GRANT ALL ON public.app_announcements TO service_role;

ALTER TABLE public.app_announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved users can read announcements"
  ON public.app_announcements FOR SELECT
  TO authenticated
  USING (public.is_approved(auth.uid()));

CREATE POLICY "Approved users can insert announcements"
  ON public.app_announcements FOR INSERT
  TO authenticated
  WITH CHECK (public.is_approved(auth.uid()) AND updated_by = auth.uid());

CREATE POLICY "Approved users can update announcements"
  ON public.app_announcements FOR UPDATE
  TO authenticated
  USING (public.is_approved(auth.uid()))
  WITH CHECK (public.is_approved(auth.uid()) AND updated_by = auth.uid());

CREATE TRIGGER app_announcements_touch_updated_at
  BEFORE UPDATE ON public.app_announcements
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.app_announcements (id, message)
VALUES ('global', 'Bem-vindos à ZFORCE, aonde tudo é feito por nerds para nerds 🤓');

ALTER PUBLICATION supabase_realtime ADD TABLE public.app_announcements;
