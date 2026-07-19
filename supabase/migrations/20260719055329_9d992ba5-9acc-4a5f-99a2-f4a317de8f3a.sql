
-- Expand event_type check to allow admin adjustments
ALTER TABLE public.user_xp_events DROP CONSTRAINT IF EXISTS user_xp_events_event_type_check;
ALTER TABLE public.user_xp_events ADD CONSTRAINT user_xp_events_event_type_check
  CHECK (event_type = ANY (ARRAY['daily_login'::text, 'guild_task_completed'::text, 'manual_grant'::text, 'manual_deduction'::text]));

CREATE OR REPLACE FUNCTION public.admin_adjust_user_xp(
  _user_id uuid,
  _delta integer,
  _reason text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_amount integer := abs(_delta);
  v_event_type text;
  v_new_total integer;
  v_new_level integer;
  v_idem text;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE='42501';
  END IF;
  IF NOT public.has_role(v_actor, 'admin'::app_role) THEN
    RAISE EXCEPTION 'Admins only' USING ERRCODE='42501';
  END IF;
  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'Target user required' USING ERRCODE='22023';
  END IF;
  IF _delta IS NULL OR _delta = 0 THEN
    RAISE EXCEPTION 'Delta must be non-zero' USING ERRCODE='22023';
  END IF;

  v_event_type := CASE WHEN _delta > 0 THEN 'manual_grant' ELSE 'manual_deduction' END;
  v_idem := v_event_type || ':' || _user_id::text || ':' || v_actor::text || ':' || extract(epoch from clock_timestamp())::text;

  INSERT INTO public.user_xp(user_id) VALUES (_user_id) ON CONFLICT DO NOTHING;

  INSERT INTO public.user_xp_events(
    user_id, recipient_user_id, event_type, xp_amount, guild_xp,
    reference_type, reference_id, event_date, idempotency_key, metadata
  ) VALUES (
    _user_id, _user_id, v_event_type, v_amount, 0,
    'admin_adjustment', NULL,
    (now() AT TIME ZONE 'America/Sao_Paulo')::date,
    v_idem,
    jsonb_build_object('actor', v_actor, 'delta', _delta, 'reason', _reason)
  );

  UPDATE public.user_xp
    SET total_xp = GREATEST(0, total_xp + _delta),
        level = public.calc_user_level(GREATEST(0, total_xp + _delta))
    WHERE user_id = _user_id
    RETURNING total_xp, level INTO v_new_total, v_new_level;

  RETURN jsonb_build_object(
    'success', true,
    'delta', _delta,
    'total_xp', v_new_total,
    'level', v_new_level
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_adjust_user_xp(uuid, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_adjust_user_xp(uuid, integer, text) TO authenticated;
