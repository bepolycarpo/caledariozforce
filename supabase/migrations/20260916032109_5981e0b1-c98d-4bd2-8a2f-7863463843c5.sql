CREATE TABLE public.checklist_task_deletions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL,
  checklist_id uuid,
  title text NOT NULL,
  responsible_id uuid,
  deleted_by uuid NOT NULL DEFAULT auth.uid(),
  deleted_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.checklist_task_deletions TO authenticated;
GRANT ALL ON public.checklist_task_deletions TO service_role;
ALTER TABLE public.checklist_task_deletions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Approved members read checklist deletions" ON public.checklist_task_deletions FOR SELECT TO authenticated USING (public.is_approved(auth.uid()));

CREATE OR REPLACE FUNCTION public.record_checklist_task_deletion()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.checklist_task_deletions(task_id, checklist_id, title, responsible_id, deleted_by)
  VALUES (OLD.id, OLD.checklist_id, OLD.title, OLD.responsible_id, auth.uid());
  RETURN OLD;
END;
$$;
CREATE TRIGGER checklist_task_deletion_log BEFORE DELETE ON public.checklist_tasks FOR EACH ROW EXECUTE FUNCTION public.record_checklist_task_deletion();

DROP POLICY IF EXISTS "Creators and admins delete checklist tasks" ON public.checklist_tasks;
CREATE POLICY "Approved members delete checklist tasks" ON public.checklist_tasks FOR DELETE TO authenticated USING (public.is_approved(auth.uid()));