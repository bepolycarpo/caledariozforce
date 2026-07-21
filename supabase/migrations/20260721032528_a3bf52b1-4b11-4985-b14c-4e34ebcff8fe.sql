
ALTER TABLE public.operational_activity
  DROP CONSTRAINT IF EXISTS operational_activity_event_type_known;

ALTER TABLE public.operational_activity
  ADD CONSTRAINT operational_activity_event_type_known CHECK (
    event_type = ANY (ARRAY[
      'item_created','title_changed','date_changed','responsible_changed',
      'status_changed','priority_changed','blocked','blocked_reason_changed',
      'next_action_changed','unblock_expected_at_changed','unblocked',
      'completed','reopened',
      'checklist_item_created','checklist_item_completed','checklist_item_reopened',
      'checklist_item_removed','checklist_item_updated',
      'overdue_checkin'
    ])
  );

CREATE OR REPLACE FUNCTION public.confirm_overdue_checkin(
  p_source text,
  p_id uuid,
  p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_title text;
  v_date date;
  v_days_late int;
  v_display_name text;
  v_email text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  IF NOT public.is_approved(v_uid) THEN
    RAISE EXCEPTION 'not_approved';
  END IF;

  SELECT display_name, email INTO v_display_name, v_email
  FROM public.profiles WHERE id = v_uid;

  IF p_source = 'post' THEN
    UPDATE public.posts
       SET completed = true,
           completed_at = now(),
           completed_by = COALESCE(v_display_name, v_email, 'usuário')
     WHERE id = p_id
       AND completed = false
   RETURNING title, date INTO v_title, v_date;

    IF v_title IS NULL THEN
      RAISE EXCEPTION 'post_not_found_or_already_done';
    END IF;

    v_days_late := GREATEST(0, (CURRENT_DATE - v_date));

    INSERT INTO public.operational_activity (post_id, actor_id, event_type, metadata)
    VALUES (p_id, v_uid, 'overdue_checkin', jsonb_build_object(
      'days_late', v_days_late,
      'note', p_note,
      'actor_name', v_display_name,
      'actor_email', v_email
    ));

  ELSIF p_source = 'daily' THEN
    UPDATE public.daily_items
       SET completed = true,
           completed_at = now(),
           completed_by = v_uid,
           completion_note = COALESCE(p_note, completion_note)
     WHERE id = p_id
       AND completed = false
   RETURNING title, date INTO v_title, v_date;

    IF v_title IS NULL THEN
      RAISE EXCEPTION 'daily_not_found_or_already_done';
    END IF;

    v_days_late := GREATEST(0, (CURRENT_DATE - v_date));

    INSERT INTO public.operational_activity (daily_item_id, actor_id, event_type, metadata)
    VALUES (p_id, v_uid, 'overdue_checkin', jsonb_build_object(
      'days_late', v_days_late,
      'note', p_note,
      'actor_name', v_display_name,
      'actor_email', v_email
    ));
  ELSE
    RAISE EXCEPTION 'invalid_source';
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'title', v_title,
    'date', v_date,
    'days_late', v_days_late,
    'actor_name', v_display_name,
    'actor_email', v_email
  );
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_overdue_checkin(text, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_overdue_checkin(text, uuid, text) TO authenticated;
