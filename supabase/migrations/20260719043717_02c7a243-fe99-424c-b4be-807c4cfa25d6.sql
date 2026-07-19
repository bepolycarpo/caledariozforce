
-- Índice único para bloquear XP duplicado por (usuário, tipo, referência).
CREATE UNIQUE INDEX IF NOT EXISTS user_xp_events_unique_reference
  ON public.user_xp_events(user_id, event_type, reference_id)
  WHERE reference_id IS NOT NULL;

-- XP configurável em tarefas da Guilda.
ALTER TABLE public.guild_tasks
  ADD COLUMN IF NOT EXISTS xp_reward integer NOT NULL DEFAULT 0
  CHECK (xp_reward >= 0 AND xp_reward <= 1000);

-- ============ QUESTS ============
CREATE TABLE public.quests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  quest_type text NOT NULL DEFAULT 'special',
  scope text NOT NULL DEFAULT 'individual',
  status text NOT NULL DEFAULT 'draft',
  xp_reward integer NOT NULL DEFAULT 0,
  starts_at timestamptz,
  ends_at timestamptz,
  repeat_rule text,
  target_type text NOT NULL DEFAULT 'manual',
  target_value integer NOT NULL DEFAULT 1,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT quests_title_len CHECK (length(btrim(title)) BETWEEN 1 AND 160),
  CONSTRAINT quests_type_valid CHECK (quest_type IN ('daily','weekly','special','onboarding')),
  CONSTRAINT quests_scope_valid CHECK (scope IN ('individual','guild')),
  CONSTRAINT quests_status_valid CHECK (status IN ('draft','active','archived')),
  CONSTRAINT quests_xp_valid CHECK (xp_reward >= 0 AND xp_reward <= 5000),
  CONSTRAINT quests_target_valid CHECK (target_value > 0)
);

GRANT SELECT ON public.quests TO authenticated;
GRANT ALL ON public.quests TO service_role;

ALTER TABLE public.quests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "quests_select_active_or_master" ON public.quests
  FOR SELECT TO authenticated
  USING (status = 'active' OR public.has_role(auth.uid(), 'master'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "quests_master_insert" ON public.quests
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'master'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "quests_master_update" ON public.quests
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'master'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'master'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "quests_master_delete" ON public.quests
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'master'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER quests_set_updated_at
  BEFORE UPDATE ON public.quests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX quests_status_idx ON public.quests(status);
CREATE INDEX quests_ends_idx ON public.quests(ends_at) WHERE ends_at IS NOT NULL;

-- ============ USER QUEST PROGRESS ============
CREATE TABLE public.user_quest_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quest_id uuid NOT NULL REFERENCES public.quests(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  current_value integer NOT NULL DEFAULT 0,
  target_value integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'active',
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (quest_id, user_id),
  CONSTRAINT uqp_status_valid CHECK (status IN ('active','completed','claimed','expired')),
  CONSTRAINT uqp_values_valid CHECK (current_value >= 0 AND target_value > 0)
);

GRANT SELECT, INSERT, UPDATE ON public.user_quest_progress TO authenticated;
GRANT ALL ON public.user_quest_progress TO service_role;

ALTER TABLE public.user_quest_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "uqp_select_own_or_master_guild" ON public.user_quest_progress
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR (
      (public.has_role(auth.uid(), 'master'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role))
      AND EXISTS (SELECT 1 FROM public.quests q WHERE q.id = quest_id AND q.scope = 'guild')
    )
  );

CREATE POLICY "uqp_insert_own" ON public.user_quest_progress
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "uqp_update_own_limited" ON public.user_quest_progress
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE INDEX uqp_user_idx ON public.user_quest_progress(user_id);
CREATE INDEX uqp_quest_idx ON public.user_quest_progress(quest_id);

CREATE TRIGGER uqp_set_updated_at
  BEFORE UPDATE ON public.user_quest_progress
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Bloqueia troca de user_id ou claimed_at pelo próprio usuário (via UPDATE direto).
CREATE OR REPLACE FUNCTION public.user_quest_progress_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Cannot change owner of progress' USING ERRCODE='42501';
  END IF;
  -- Só a RPC de claim (executando como definer) pode setar claimed_at.
  IF NEW.claimed_at IS DISTINCT FROM OLD.claimed_at
     AND current_setting('app.claim_ctx', true) IS DISTINCT FROM 'quest_claim' THEN
    RAISE EXCEPTION 'claimed_at may only change via claim_quest_reward' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END; $$;

CREATE TRIGGER user_quest_progress_guard_trg
  BEFORE UPDATE ON public.user_quest_progress
  FOR EACH ROW EXECUTE FUNCTION public.user_quest_progress_guard();

REVOKE EXECUTE ON FUNCTION public.user_quest_progress_guard() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.personal_tasks_guard() FROM PUBLIC, anon, authenticated;

-- ============ CLAIM QUEST REWARD ============
CREATE OR REPLACE FUNCTION public.claim_quest_reward(_quest_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_progress public.user_quest_progress;
  v_quest public.quests;
  v_awarded boolean := false;
  v_xp public.user_xp;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE='42501'; END IF;

  SELECT * INTO v_quest FROM public.quests WHERE id = _quest_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Quest not found' USING ERRCODE='02000'; END IF;
  IF v_quest.status <> 'active' THEN RAISE EXCEPTION 'Quest not active' USING ERRCODE='42501'; END IF;
  IF v_quest.ends_at IS NOT NULL AND v_quest.ends_at < now() THEN
    RAISE EXCEPTION 'Quest expired' USING ERRCODE='42501';
  END IF;

  SELECT * INTO v_progress
    FROM public.user_quest_progress
    WHERE quest_id = _quest_id AND user_id = v_uid
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No progress yet' USING ERRCODE='02000';
  END IF;

  IF v_progress.status = 'claimed' OR v_progress.claimed_at IS NOT NULL THEN
    RETURN jsonb_build_object('awarded', false, 'already_claimed', true, 'xp_awarded', 0);
  END IF;

  IF v_progress.current_value < v_progress.target_value THEN
    RAISE EXCEPTION 'Quest not completed yet' USING ERRCODE='42501';
  END IF;

  -- Registra evento de XP (idempotente via índice único).
  INSERT INTO public.user_xp(user_id) VALUES (v_uid) ON CONFLICT (user_id) DO NOTHING;
  BEGIN
    INSERT INTO public.user_xp_events(user_id, event_type, xp_amount, reference_type, reference_id, metadata)
    VALUES (v_uid, 'quest_completed', v_quest.xp_reward, 'quest', _quest_id,
      jsonb_build_object('quest_title', v_quest.title, 'quest_type', v_quest.quest_type));
    v_awarded := true;
  EXCEPTION WHEN unique_violation THEN
    v_awarded := false;
  END;

  IF v_awarded AND v_quest.xp_reward > 0 THEN
    UPDATE public.user_xp
      SET total_xp = total_xp + v_quest.xp_reward,
          level = public.calc_xp_level(total_xp + v_quest.xp_reward)
      WHERE user_id = v_uid
      RETURNING * INTO v_xp;
  ELSE
    SELECT * INTO v_xp FROM public.user_xp WHERE user_id = v_uid;
  END IF;

  PERFORM set_config('app.claim_ctx', 'quest_claim', true);
  UPDATE public.user_quest_progress
    SET status = 'claimed', claimed_at = now(),
        completed_at = COALESCE(completed_at, now())
    WHERE id = v_progress.id;
  PERFORM set_config('app.claim_ctx', '', true);

  RETURN jsonb_build_object(
    'awarded', v_awarded,
    'already_claimed', NOT v_awarded,
    'xp_awarded', CASE WHEN v_awarded THEN v_quest.xp_reward ELSE 0 END,
    'total_xp', COALESCE(v_xp.total_xp, 0),
    'level', COALESCE(v_xp.level, 1)
  );
END; $$;

REVOKE EXECUTE ON FUNCTION public.claim_quest_reward(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_quest_reward(uuid) TO authenticated;

-- Atualiza trigger de XP de tarefas da Guilda para respeitar xp_reward configurável.
CREATE OR REPLACE FUNCTION public.trg_xp_on_guild_task_completed()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_amount integer;
  v_inserted boolean := false;
BEGIN
  IF NEW.status = 'completed'
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status)
     AND NEW.assigned_to IS NOT NULL THEN

    IF NEW.xp_reward IS NOT NULL AND NEW.xp_reward > 0 THEN
      v_amount := NEW.xp_reward;
    ELSE
      v_amount := CASE NEW.priority
        WHEN 'urgent' THEN 50
        WHEN 'high' THEN 30
        WHEN 'normal' THEN 20
        WHEN 'low' THEN 10
        ELSE 20
      END;
    END IF;

    INSERT INTO public.user_xp(user_id) VALUES (NEW.assigned_to)
      ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.user_xp_events(
      user_id, event_type, xp_amount, reference_type, reference_id, metadata
    ) VALUES (
      NEW.assigned_to, 'guild_task_completed', v_amount, 'guild_task', NEW.id,
      jsonb_build_object('priority', NEW.priority, 'title', NEW.title, 'xp_reward', NEW.xp_reward)
    )
    ON CONFLICT DO NOTHING;

    GET DIAGNOSTICS v_inserted = ROW_COUNT;

    IF v_inserted THEN
      UPDATE public.user_xp
        SET total_xp = total_xp + v_amount,
            level = public.calc_xp_level(total_xp + v_amount)
        WHERE user_id = NEW.assigned_to;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;
