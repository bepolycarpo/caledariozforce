ALTER TABLE public.checklist_tasks DROP CONSTRAINT IF EXISTS checklist_task_occurrence_unique;

CREATE UNIQUE INDEX IF NOT EXISTS checklist_task_occurrence_unique_idx
  ON public.checklist_tasks (recurrence_template_id, scheduled_date, scheduled_time)
  NULLS NOT DISTINCT
  WHERE recurrence_template_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.generate_checklist_occurrences(_through date DEFAULT (CURRENT_DATE + 30))
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  tmpl public.checklist_tasks;
  d date;
  slot time;
  created_count integer := 0;
  should_create boolean;
  start_weekday integer;
  weekdays jsonb;
BEGIN
  IF NOT public.is_approved(auth.uid()) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  IF _through > CURRENT_DATE + 90 THEN _through := CURRENT_DATE + 90; END IF;

  FOR tmpl IN SELECT * FROM public.checklist_tasks WHERE is_recurrence_template AND NOT is_archived AND recurrence <> 'none' LOOP
    d := GREATEST(tmpl.scheduled_date, CURRENT_DATE - 1);
    WHILE d <= _through LOOP
      should_create := false;
      IF tmpl.recurrence = 'daily' THEN should_create := true;
      ELSIF tmpl.recurrence = 'weekdays' THEN should_create := EXTRACT(ISODOW FROM d) BETWEEN 1 AND 5;
      ELSIF tmpl.recurrence = 'weekly' THEN should_create := EXTRACT(ISODOW FROM d) = EXTRACT(ISODOW FROM tmpl.scheduled_date);
      ELSIF tmpl.recurrence = 'monthly' THEN should_create := EXTRACT(DAY FROM d) = EXTRACT(DAY FROM tmpl.scheduled_date);
      ELSIF tmpl.recurrence = 'custom' THEN
        weekdays := COALESCE(tmpl.recurrence_config->'weekdays', '[]'::jsonb);
        start_weekday := EXTRACT(ISODOW FROM d)::integer;
        should_create := weekdays @> to_jsonb(ARRAY[start_weekday]);
      END IF;

      IF should_create THEN
        IF cardinality(tmpl.time_slots) > 0 THEN
          FOREACH slot IN ARRAY tmpl.time_slots LOOP
            INSERT INTO public.checklist_tasks(checklist_id,title,description,responsible_id,scheduled_date,scheduled_time,due_at,priority,recurrence,recurrence_config,is_recurrence_template,recurrence_template_id,status,note,position,created_by)
            VALUES (tmpl.checklist_id,tmpl.title,tmpl.description,tmpl.responsible_id,d,slot,(d + slot)::timestamptz,tmpl.priority,tmpl.recurrence,tmpl.recurrence_config,false,tmpl.id,'not_started',tmpl.note,tmpl.position,auth.uid())
            ON CONFLICT (recurrence_template_id, scheduled_date, scheduled_time) WHERE recurrence_template_id IS NOT NULL DO NOTHING;
            IF FOUND THEN created_count := created_count + 1; END IF;
          END LOOP;
        ELSE
          INSERT INTO public.checklist_tasks(checklist_id,title,description,responsible_id,scheduled_date,scheduled_time,due_at,priority,recurrence,recurrence_config,is_recurrence_template,recurrence_template_id,status,note,position,created_by)
          VALUES (tmpl.checklist_id,tmpl.title,tmpl.description,tmpl.responsible_id,d,tmpl.scheduled_time,CASE WHEN tmpl.scheduled_time IS NULL THEN NULL ELSE (d + tmpl.scheduled_time)::timestamptz END,tmpl.priority,tmpl.recurrence,tmpl.recurrence_config,false,tmpl.id,'not_started',tmpl.note,tmpl.position,auth.uid())
          ON CONFLICT (recurrence_template_id, scheduled_date, scheduled_time) WHERE recurrence_template_id IS NOT NULL DO NOTHING;
          IF FOUND THEN created_count := created_count + 1; END IF;
        END IF;
      END IF;
      d := d + 1;
    END LOOP;
  END LOOP;
  RETURN created_count;
END;
$$;