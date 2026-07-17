
-- =========================================================
-- ONDA 6.6: Guild Tasks + Daily XP Foundation (main)
-- =========================================================

-- 1) GUILD TASKS
CREATE TABLE public.guild_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (length(btrim(title)) > 0),
  description text,
  assigned_to uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','in_progress','completed','cancelled')),
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  due_date date,
  started_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT guild_tasks_completed_coherent CHECK (
    (status = 'completed' AND completed_at IS NOT NULL)
    OR (status <> 'completed' AND completed_at IS NULL)
  ),
  CONSTRAINT guild_tasks_cancelled_coherent CHECK (
    (status = 'cancelled' AND cancelled_at IS NOT NULL)
    OR (status <> 'cancelled' AND cancelled_at IS NULL)
  )
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.guild_tasks TO authenticated;
GRANT ALL ON public.guild_tasks TO service_role;

CREATE INDEX idx_guild_tasks_assigned_to ON public.guild_tasks(assigned_to);
CREATE INDEX idx_guild_tasks_status ON public.guild_tasks(status);
CREATE INDEX idx_guild_tasks_priority ON public.guild_tasks(priority);
CREATE INDEX idx_guild_tasks_due_date ON public.guild_tasks(due_date);
CREATE INDEX idx_guild_tasks_created_at ON public.guild_tasks(created_at DESC);
CREATE INDEX idx_guild_tasks_assigned_status ON public.guild_tasks(assigned_to, status);

ALTER TABLE public.guild_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Master reads all guild tasks" ON public.guild_tasks
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'master'::app_role) OR public.has_role(auth.uid(),'admin'::app_role));

CREATE POLICY "Member reads own guild tasks" ON public.guild_tasks
  FOR SELECT TO authenticated
  USING (assigned_to = auth.uid());

CREATE POLICY "Master creates guild tasks" ON public.guild_tasks
  FOR INSERT TO authenticated
  WITH CHECK (
    (public.has_role(auth.uid(),'master'::app_role) OR public.has_role(auth.uid(),'admin'::app_role))
    AND created_by = auth.uid()
    AND public.is_approved(assigned_to)
  );

CREATE POLICY "Master updates guild tasks" ON public.guild_tasks
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'master'::app_role) OR public.has_role(auth.uid(),'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(),'master'::app_role) OR public.has_role(auth.uid(),'admin'::app_role));

CREATE POLICY "Master deletes guild tasks" ON public.guild_tasks
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(),'master'::app_role) OR public.has_role(auth.uid(),'admin'::app_role));

CREATE TRIGGER trg_guild_tasks_updated_at
  BEFORE UPDATE ON public.guild_tasks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.guild_tasks_sync_dates()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.status = 'in_progress' AND NEW.started_at IS NULL THEN
    NEW.started_at := now();
  END IF;
  IF NEW.status = 'completed' AND NEW.completed_at IS NULL THEN
    NEW.completed_at := now();
  END IF;
  IF NEW.status <> 'completed' THEN
    NEW.completed_at := NULL;
  END IF;
  IF NEW.status = 'cancelled' AND NEW.cancelled_at IS NULL THEN
    NEW.cancelled_at := now();
  END IF;
  IF NEW.status <> 'cancelled' THEN
    NEW.cancelled_at := NULL;
  END IF;
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_guild_tasks_sync_dates
  BEFORE INSERT OR UPDATE ON public.guild_tasks
  FOR EACH ROW EXECUTE FUNCTION public.guild_tasks_sync_dates();

CREATE OR REPLACE FUNCTION public.set_my_guild_task_status(_task_id uuid, _new_status text)
RETURNS public.guild_tasks
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t public.guild_tasks; v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE='42501'; END IF;
  IF _new_status NOT IN ('pending','in_progress','completed') THEN
    RAISE EXCEPTION 'Invalid status' USING ERRCODE='22023';
  END IF;
  SELECT * INTO t FROM public.guild_tasks WHERE id = _task_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Task not found' USING ERRCODE='02000'; END IF;
  IF t.assigned_to <> v_uid THEN
    RAISE EXCEPTION 'Not your task' USING ERRCODE='42501';
  END IF;
  IF t.status = 'cancelled' THEN
    RAISE EXCEPTION 'Task is cancelled' USING ERRCODE='42501';
  END IF;
  IF NOT (
    (t.status='pending' AND _new_status='in_progress')
    OR (t.status='in_progress' AND _new_status IN ('completed','pending'))
    OR (t.status='completed' AND _new_status IN ('pending','in_progress'))
  ) THEN
    RAISE EXCEPTION 'Invalid transition' USING ERRCODE='22023';
  END IF;
  UPDATE public.guild_tasks SET status = _new_status WHERE id = _task_id RETURNING * INTO t;
  RETURN t;
END; $$;

REVOKE ALL ON FUNCTION public.set_my_guild_task_status(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_my_guild_task_status(uuid, text) TO authenticated;

-- 2) USER XP
CREATE TABLE public.user_xp (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  total_xp integer NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
  level integer NOT NULL DEFAULT 1 CHECK (level >= 1),
  current_streak integer NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak integer NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
  last_daily_reward_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.user_xp TO authenticated;
GRANT ALL ON public.user_xp TO service_role;
ALTER TABLE public.user_xp ENABLE ROW LEVEL SECURITY;
CREATE POLICY "User reads own xp" ON public.user_xp
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Admin reads all xp" ON public.user_xp
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'::app_role));
CREATE TRIGGER trg_user_xp_updated_at
  BEFORE UPDATE ON public.user_xp
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.user_xp_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type IN ('daily_login','guild_task_completed','manual_grant')),
  xp_amount integer NOT NULL CHECK (xp_amount > 0),
  reference_type text,
  reference_id uuid,
  event_date date,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.user_xp_events TO authenticated;
GRANT ALL ON public.user_xp_events TO service_role;
CREATE UNIQUE INDEX uq_user_xp_events_daily_login
  ON public.user_xp_events(user_id, event_date)
  WHERE event_type = 'daily_login';
CREATE INDEX idx_user_xp_events_user ON public.user_xp_events(user_id, created_at DESC);
ALTER TABLE public.user_xp_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "User reads own xp events" ON public.user_xp_events
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Admin reads all xp events" ON public.user_xp_events
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'::app_role));

CREATE OR REPLACE FUNCTION public.calc_xp_level(_xp integer)
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT GREATEST(1, floor(sqrt(GREATEST(_xp,0)::numeric / 100))::int + 1)
$$;

CREATE OR REPLACE FUNCTION public.claim_daily_xp()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_today date;
  v_amount integer := 10;
  v_xp public.user_xp;
  v_inserted boolean := false;
  v_new_streak integer;
  v_next_level_xp integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE='42501'; END IF;
  v_today := (now() AT TIME ZONE 'America/Sao_Paulo')::date;

  INSERT INTO public.user_xp(user_id) VALUES (v_uid) ON CONFLICT (user_id) DO NOTHING;

  BEGIN
    INSERT INTO public.user_xp_events(user_id, event_type, xp_amount, event_date)
      VALUES (v_uid, 'daily_login', v_amount, v_today);
    v_inserted := true;
  EXCEPTION WHEN unique_violation THEN
    v_inserted := false;
  END;

  IF v_inserted THEN
    SELECT * INTO v_xp FROM public.user_xp WHERE user_id = v_uid FOR UPDATE;
    IF v_xp.last_daily_reward_date = v_today - INTERVAL '1 day' THEN
      v_new_streak := v_xp.current_streak + 1;
    ELSIF v_xp.last_daily_reward_date = v_today THEN
      v_new_streak := v_xp.current_streak;
    ELSE
      v_new_streak := 1;
    END IF;

    UPDATE public.user_xp SET
      total_xp = total_xp + v_amount,
      level = public.calc_xp_level(total_xp + v_amount),
      current_streak = v_new_streak,
      longest_streak = GREATEST(longest_streak, v_new_streak),
      last_daily_reward_date = v_today
    WHERE user_id = v_uid RETURNING * INTO v_xp;
  ELSE
    SELECT * INTO v_xp FROM public.user_xp WHERE user_id = v_uid;
  END IF;

  v_next_level_xp := 100 * (v_xp.level) * (v_xp.level);

  RETURN jsonb_build_object(
    'awarded', v_inserted,
    'already_claimed', NOT v_inserted,
    'xp_awarded', CASE WHEN v_inserted THEN v_amount ELSE 0 END,
    'total_xp', v_xp.total_xp,
    'level', v_xp.level,
    'current_streak', v_xp.current_streak,
    'longest_streak', v_xp.longest_streak,
    'next_level_xp', v_next_level_xp
  );
END; $$;

REVOKE ALL ON FUNCTION public.claim_daily_xp() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_daily_xp() TO authenticated;

-- 3) Push notification when a guild task is assigned
CREATE OR REPLACE FUNCTION public.trg_push_guild_task_assigned()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.assigned_to IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NEW.assigned_to IS NOT DISTINCT FROM OLD.assigned_to THEN
    RETURN NEW;
  END IF;
  PERFORM public.push_dispatch(jsonb_build_object(
    'title', 'Alerta ZFORCE — Guilda',
    'body', 'Nova tarefa da Guilda: ' || NEW.title,
    'url', '/tarefas-da-guilda',
    'tag', 'zforce-guild-task-' || NEW.id::text,
    'onlyUserId', NEW.assigned_to,
    'prefKey', 'notify_task_assigned'
  ));
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_guild_tasks_notify_assigned
  AFTER INSERT OR UPDATE OF assigned_to ON public.guild_tasks
  FOR EACH ROW EXECUTE FUNCTION public.trg_push_guild_task_assigned();
