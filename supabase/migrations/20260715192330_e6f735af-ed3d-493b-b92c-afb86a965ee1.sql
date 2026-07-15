
-- ============================================================
-- ENUMS
-- ============================================================
CREATE TYPE public.operations_horizon AS ENUM ('short','medium','long');
CREATE TYPE public.operations_status  AS ENUM ('todo','in_progress','waiting','blocked','done','canceled');
CREATE TYPE public.operations_priority AS ENUM ('low','normal','high','urgent');
CREATE TYPE public.operations_complexity AS ENUM ('small','medium','large','strategic');

-- ============================================================
-- MISSIONS TABLE
-- ============================================================
CREATE TABLE public.operations_missions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  category text,
  owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  collaborator_ids uuid[] NOT NULL DEFAULT '{}',
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  horizon public.operations_horizon NOT NULL DEFAULT 'short',
  status public.operations_status NOT NULL DEFAULT 'todo',
  priority public.operations_priority NOT NULL DEFAULT 'normal',
  complexity public.operations_complexity NOT NULL DEFAULT 'medium',
  estimated_effort_min integer,
  due_date date,
  due_time time,
  topics jsonb NOT NULL DEFAULT '[]'::jsonb,
  completed_at timestamptz,
  completed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  completion_note text,
  previous_status public.operations_status,
  previous_horizon public.operations_horizon,
  reopened_at timestamptz,
  reopened_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ops_missions_owner_idx ON public.operations_missions(owner_id);
CREATE INDEX ops_missions_created_by_idx ON public.operations_missions(created_by);
CREATE INDEX ops_missions_status_idx ON public.operations_missions(status);
CREATE INDEX ops_missions_due_idx ON public.operations_missions(due_date);
CREATE INDEX ops_missions_collab_idx ON public.operations_missions USING gin (collaborator_ids);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.operations_missions TO authenticated;
GRANT ALL ON public.operations_missions TO service_role;

ALTER TABLE public.operations_missions ENABLE ROW LEVEL SECURITY;

-- helper: can the current user see this mission?
CREATE OR REPLACE FUNCTION public.can_view_operations_mission(_mission public.operations_missions)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT
    auth.uid() = _mission.owner_id
    OR auth.uid() = _mission.created_by
    OR auth.uid() = ANY(_mission.collaborator_ids)
    OR public.has_role(auth.uid(), 'admin'::app_role)
$$;

CREATE OR REPLACE FUNCTION public.can_edit_operations_mission(_mission public.operations_missions)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT
    auth.uid() = _mission.owner_id
    OR auth.uid() = _mission.created_by
    OR public.has_role(auth.uid(), 'admin'::app_role)
$$;

CREATE POLICY "ops missions select" ON public.operations_missions
  FOR SELECT TO authenticated
  USING (public.can_view_operations_mission(operations_missions));

CREATE POLICY "ops missions insert" ON public.operations_missions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = created_by AND public.is_approved(auth.uid()));

CREATE POLICY "ops missions update" ON public.operations_missions
  FOR UPDATE TO authenticated
  USING (
    auth.uid() = owner_id
    OR auth.uid() = created_by
    OR auth.uid() = ANY(collaborator_ids)
    OR public.has_role(auth.uid(), 'admin'::app_role)
  );

CREATE POLICY "ops missions delete" ON public.operations_missions
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER ops_missions_touch
  BEFORE UPDATE ON public.operations_missions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- HISTORY TABLE
-- ============================================================
CREATE TABLE public.operations_mission_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id uuid NOT NULL REFERENCES public.operations_missions(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  diff jsonb,
  at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ops_history_mission_idx ON public.operations_mission_history(mission_id, at DESC);

GRANT SELECT, INSERT ON public.operations_mission_history TO authenticated;
GRANT ALL ON public.operations_mission_history TO service_role;

ALTER TABLE public.operations_mission_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ops history select" ON public.operations_mission_history
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.operations_missions m
      WHERE m.id = mission_id
        AND (
          auth.uid() = m.owner_id
          OR auth.uid() = m.created_by
          OR auth.uid() = ANY(m.collaborator_ids)
          OR public.has_role(auth.uid(), 'admin'::app_role)
        )
    )
  );

CREATE POLICY "ops history insert" ON public.operations_mission_history
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- history trigger
CREATE OR REPLACE FUNCTION public.record_operations_mission_history()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_diff jsonb;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.operations_mission_history(mission_id, user_id, action, diff)
    VALUES (NEW.id, NEW.created_by, 'create', to_jsonb(NEW));
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    SELECT jsonb_object_agg(key, jsonb_build_object('old', to_jsonb(OLD)->key, 'new', to_jsonb(NEW)->key))
      INTO v_diff
    FROM (
      SELECT key FROM jsonb_each(to_jsonb(NEW))
      WHERE key NOT IN ('updated_at','created_at')
        AND to_jsonb(NEW)->key IS DISTINCT FROM to_jsonb(OLD)->key
    ) k;
    IF v_diff IS NOT NULL AND v_diff <> '{}'::jsonb THEN
      INSERT INTO public.operations_mission_history(mission_id, user_id, action, diff)
      VALUES (NEW.id, auth.uid(), 'update', v_diff);
    END IF;
    RETURN NEW;
  END IF;
  RETURN NULL;
END; $$;

CREATE TRIGGER ops_missions_history
  AFTER INSERT OR UPDATE ON public.operations_missions
  FOR EACH ROW EXECUTE FUNCTION public.record_operations_mission_history();

-- ============================================================
-- DAILY ITEMS: completion fields
-- ============================================================
ALTER TABLE public.daily_items
  ADD COLUMN IF NOT EXISTS completed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS completed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS completion_note text;

CREATE INDEX IF NOT EXISTS daily_items_completed_idx ON public.daily_items(completed);

-- ============================================================
-- RPCs
-- ============================================================
CREATE OR REPLACE FUNCTION public.complete_operations_mission(
  _mission_id uuid, _note text DEFAULT NULL
) RETURNS public.operations_missions
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m public.operations_missions; v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE='42501'; END IF;
  SELECT * INTO m FROM public.operations_missions WHERE id = _mission_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Mission not found' USING ERRCODE='02000'; END IF;
  IF NOT (
    v_uid = m.owner_id OR v_uid = m.created_by
    OR v_uid = ANY(m.collaborator_ids)
    OR public.has_role(v_uid,'admin'::app_role)
  ) THEN
    RAISE EXCEPTION 'Sem permissão para concluir esta missão' USING ERRCODE='42501';
  END IF;
  UPDATE public.operations_missions SET
    previous_status = CASE WHEN status <> 'done' THEN status ELSE previous_status END,
    previous_horizon = horizon,
    status = 'done',
    completed_at = now(),
    completed_by = v_uid,
    completion_note = COALESCE(_note, completion_note)
  WHERE id = _mission_id RETURNING * INTO m;
  RETURN m;
END; $$;

CREATE OR REPLACE FUNCTION public.reopen_operations_mission(
  _mission_id uuid, _new_status public.operations_status DEFAULT NULL
) RETURNS public.operations_missions
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m public.operations_missions; v_uid uuid := auth.uid(); v_target public.operations_status;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE='42501'; END IF;
  SELECT * INTO m FROM public.operations_missions WHERE id = _mission_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Mission not found' USING ERRCODE='02000'; END IF;
  IF NOT (v_uid = m.owner_id OR v_uid = m.created_by OR public.has_role(v_uid,'admin'::app_role)) THEN
    RAISE EXCEPTION 'Sem permissão para reabrir esta missão' USING ERRCODE='42501';
  END IF;
  v_target := COALESCE(_new_status, m.previous_status, 'todo');
  IF v_target = 'done' THEN v_target := 'todo'; END IF;
  UPDATE public.operations_missions SET
    status = v_target,
    horizon = COALESCE(m.previous_horizon, m.horizon),
    completed_at = NULL, completed_by = NULL, completion_note = NULL,
    reopened_at = now(), reopened_by = v_uid
  WHERE id = _mission_id RETURNING * INTO m;
  RETURN m;
END; $$;

CREATE OR REPLACE FUNCTION public.move_operations_mission(
  _mission_id uuid, _new_horizon public.operations_horizon
) RETURNS public.operations_missions
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m public.operations_missions; v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE='42501'; END IF;
  SELECT * INTO m FROM public.operations_missions WHERE id = _mission_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Mission not found' USING ERRCODE='02000'; END IF;
  IF NOT (v_uid = m.owner_id OR v_uid = m.created_by OR public.has_role(v_uid,'admin'::app_role)) THEN
    RAISE EXCEPTION 'Sem permissão' USING ERRCODE='42501';
  END IF;
  UPDATE public.operations_missions SET horizon = _new_horizon
    WHERE id = _mission_id RETURNING * INTO m;
  RETURN m;
END; $$;

CREATE OR REPLACE FUNCTION public.complete_daily_item(
  _item_id uuid, _note text DEFAULT NULL
) RETURNS public.daily_items
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE it public.daily_items; v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE='42501'; END IF;
  SELECT * INTO it FROM public.daily_items WHERE id = _item_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Item not found' USING ERRCODE='02000'; END IF;
  IF NOT (v_uid = it.owner_id OR public.has_role(v_uid,'admin'::app_role)) THEN
    RAISE EXCEPTION 'Sem permissão para concluir este item' USING ERRCODE='42501';
  END IF;
  UPDATE public.daily_items SET
    completed = true,
    completed_at = now(),
    completed_by = v_uid,
    completion_note = COALESCE(_note, completion_note),
    progress = 100
  WHERE id = _item_id RETURNING * INTO it;
  RETURN it;
END; $$;

CREATE OR REPLACE FUNCTION public.uncomplete_daily_item(_item_id uuid)
RETURNS public.daily_items
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE it public.daily_items; v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE='42501'; END IF;
  SELECT * INTO it FROM public.daily_items WHERE id = _item_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Item not found' USING ERRCODE='02000'; END IF;
  IF NOT (v_uid = it.owner_id OR public.has_role(v_uid,'admin'::app_role)) THEN
    RAISE EXCEPTION 'Sem permissão' USING ERRCODE='42501';
  END IF;
  UPDATE public.daily_items SET
    completed = false, completed_at = NULL, completed_by = NULL, completion_note = NULL
  WHERE id = _item_id RETURNING * INTO it;
  RETURN it;
END; $$;
