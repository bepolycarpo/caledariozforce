
-- Personal tasks: agenda particular estritamente privada por usuário.
CREATE TABLE public.personal_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'pending',
  priority text NOT NULL DEFAULT 'normal',
  due_date date,
  due_time time,
  location text,
  contact_name text,
  contact_phone text,
  reminder_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT personal_tasks_title_len CHECK (length(btrim(title)) BETWEEN 1 AND 200),
  CONSTRAINT personal_tasks_desc_len CHECK (description IS NULL OR length(description) <= 2000),
  CONSTRAINT personal_tasks_location_len CHECK (location IS NULL OR length(location) <= 200),
  CONSTRAINT personal_tasks_contact_name_len CHECK (contact_name IS NULL OR length(contact_name) <= 120),
  CONSTRAINT personal_tasks_contact_phone_len CHECK (contact_phone IS NULL OR length(contact_phone) <= 40),
  CONSTRAINT personal_tasks_status_valid CHECK (status IN ('pending','completed','cancelled')),
  CONSTRAINT personal_tasks_priority_valid CHECK (priority IN ('low','normal','high','urgent')),
  CONSTRAINT personal_tasks_completed_coherent CHECK (
    (status = 'completed' AND completed_at IS NOT NULL) OR
    (status <> 'completed' AND completed_at IS NULL)
  )
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.personal_tasks TO authenticated;
GRANT ALL ON public.personal_tasks TO service_role;

ALTER TABLE public.personal_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "personal_tasks_select_own" ON public.personal_tasks
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "personal_tasks_insert_own" ON public.personal_tasks
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "personal_tasks_update_own" ON public.personal_tasks
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "personal_tasks_delete_own" ON public.personal_tasks
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

CREATE INDEX personal_tasks_user_idx ON public.personal_tasks(user_id);
CREATE INDEX personal_tasks_user_status_idx ON public.personal_tasks(user_id, status);
CREATE INDEX personal_tasks_user_due_idx ON public.personal_tasks(user_id, due_date);
CREATE INDEX personal_tasks_user_priority_idx ON public.personal_tasks(user_id, priority);
CREATE INDEX personal_tasks_reminder_idx ON public.personal_tasks(reminder_at) WHERE reminder_at IS NOT NULL;

CREATE TRIGGER personal_tasks_set_updated_at
  BEFORE UPDATE ON public.personal_tasks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Bloqueia troca de user_id.
CREATE OR REPLACE FUNCTION public.personal_tasks_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Cannot change owner of a personal task' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END; $$;

CREATE TRIGGER personal_tasks_guard_trg
  BEFORE UPDATE ON public.personal_tasks
  FOR EACH ROW EXECUTE FUNCTION public.personal_tasks_guard();
