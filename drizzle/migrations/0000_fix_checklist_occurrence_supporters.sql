CREATE OR REPLACE FUNCTION public.generate_checklist_occurrences(_through date DEFAULT (CURRENT_DATE + 30))
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  tmpl public.checklist_tasks;
  d date;
  slot time;
  slots time[];
  new_id uuid;
  created_count integer := 0;
  should_create boolean;
  weekdays jsonb;
BEGIN
  IF NOT public.is_approved(auth.uid()) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  IF _through > CURRENT_DATE + 90 THEN _through := CURRENT_DATE + 90; END IF;

  FOR tmpl IN SELECT * FROM public.checklist_tasks WHERE is_recurrence_template AND NOT is_archived AND recurrence <> 'none' LOOP
    d := GREATEST(tmpl.scheduled_date, CURRENT_DATE - 1);
    IF cardinality(COALESCE(tmpl.time_slots, '{}'::time[])) > 0 THEN
      slots := tmpl.time_slots;
    ELSE
      slots := ARRAY[tmpl.scheduled_time]::time[];
    END IF;

    WHILE d <= _through LOOP
      should_create := CASE tmpl.recurrence
        WHEN 'daily' THEN true
        WHEN 'weekdays' THEN EXTRACT(ISODOW FROM d) BETWEEN 1 AND 5
        WHEN 'weekly' THEN EXTRACT(ISODOW FROM d) = EXTRACT(ISODOW FROM tmpl.scheduled_date)
        WHEN 'monthly' THEN EXTRACT(DAY FROM d) = EXTRACT(DAY FROM tmpl.scheduled_date)
        WHEN 'custom' THEN COALESCE(tmpl.recurrence_config->'weekdays', '[]'::jsonb) @> to_jsonb(ARRAY[EXTRACT(ISODOW FROM d)::integer])
        ELSE false
      END;

      IF should_create THEN
        FOREACH slot IN ARRAY slots LOOP
          INSERT INTO public.checklist_tasks(checklist_id,title,description,responsible_id,scheduled_date,scheduled_time,due_at,priority,recurrence,recurrence_config,is_recurrence_template,recurrence_template_id,status,note,position,created_by)
          VALUES (tmpl.checklist_id,tmpl.title,tmpl.description,tmpl.responsible_id,d,slot,
                  CASE WHEN slot IS NULL THEN NULL ELSE (d + slot)::timestamptz END,
                  tmpl.priority,tmpl.recurrence,tmpl.recurrence_config,false,tmpl.id,'not_started',tmpl.note,tmpl.position,auth.uid())
          ON CONFLICT (recurrence_template_id, scheduled_date, scheduled_time) WHERE recurrence_template_id IS NOT NULL DO NOTHING
          RETURNING id INTO new_id;

          IF new_id IS NOT NULL THEN
            created_count := created_count + 1;
            INSERT INTO public.checklist_task_supporters(task_id, user_id, added_by)
            SELECT new_id, s.user_id, auth.uid()
            FROM public.checklist_task_supporters s
            WHERE s.task_id = tmpl.id
            ON CONFLICT DO NOTHING;
            new_id := NULL;
          END IF;
        END LOOP;
      END IF;
      d := d + 1;
    END LOOP;
  END LOOP;
  RETURN created_count;
END;
$function$;