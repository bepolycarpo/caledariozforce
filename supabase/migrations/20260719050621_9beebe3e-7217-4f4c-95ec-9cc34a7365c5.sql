
-- =====================================================================
-- ONDA 7.1 FASE 1 — Gamificação: fundação
-- =====================================================================

-- 1) user_xp: contadores de contribuição
ALTER TABLE public.user_xp
  ADD COLUMN IF NOT EXISTS posts_created_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS posts_completed_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS guild_tasks_completed_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS quests_completed_count integer NOT NULL DEFAULT 0;

DO $$ BEGIN
  ALTER TABLE public.user_xp ADD CONSTRAINT user_xp_total_xp_nonneg CHECK (total_xp >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE public.user_xp ADD CONSTRAINT user_xp_level_min CHECK (level >= 1);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2) user_xp_events (ledger): guild_xp, recipient_user_id, idempotency_key
ALTER TABLE public.user_xp_events
  ADD COLUMN IF NOT EXISTS guild_xp integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS recipient_user_id uuid,
  ADD COLUMN IF NOT EXISTS idempotency_key text;

-- Backfill recipient_user_id = user_id para eventos antigos
UPDATE public.user_xp_events SET recipient_user_id = user_id WHERE recipient_user_id IS NULL;

-- Backfill idempotency_key determinística p/ eventos antigos
UPDATE public.user_xp_events
   SET idempotency_key = 'legacy:' || event_type || ':' || COALESCE(reference_id::text, id::text) || ':' || COALESCE(user_id::text,'-') || ':' || COALESCE(event_date::text,'-') || ':' || id::text
 WHERE idempotency_key IS NULL;

ALTER TABLE public.user_xp_events
  ALTER COLUMN idempotency_key SET NOT NULL;

DO $$ BEGIN
  ALTER TABLE public.user_xp_events ADD CONSTRAINT user_xp_events_idem_unique UNIQUE (idempotency_key);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.user_xp_events ADD CONSTRAINT user_xp_events_xp_nonneg CHECK (xp_amount >= 0 AND guild_xp >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE public.user_xp_events ADD CONSTRAINT user_xp_events_xp_positive CHECK (xp_amount > 0 OR guild_xp > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Ledger imutável: sem UPDATE/DELETE para authenticated/anon
REVOKE UPDATE, DELETE ON public.user_xp_events FROM anon, authenticated, PUBLIC;
-- Policies existentes garantem SELECT; garantimos que não haja policies de UPDATE/DELETE
DO $$ BEGIN
  DROP POLICY IF EXISTS "Deny update on user_xp_events" ON public.user_xp_events;
  CREATE POLICY "Deny update on user_xp_events" ON public.user_xp_events
    AS RESTRICTIVE FOR UPDATE TO authenticated, anon USING (false) WITH CHECK (false);
  DROP POLICY IF EXISTS "Deny delete on user_xp_events" ON public.user_xp_events;
  CREATE POLICY "Deny delete on user_xp_events" ON public.user_xp_events
    AS RESTRICTIVE FOR DELETE TO authenticated, anon USING (false);
END $$;

CREATE INDEX IF NOT EXISTS idx_user_xp_events_recipient_created ON public.user_xp_events(recipient_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_xp_events_type_ref ON public.user_xp_events(event_type, reference_id);

-- 3) guild_progress: singleton
CREATE TABLE IF NOT EXISTS public.guild_progress (
  id uuid PRIMARY KEY DEFAULT '00000000-0000-0000-0000-000000000001'::uuid,
  total_xp integer NOT NULL DEFAULT 0,
  level integer NOT NULL DEFAULT 1,
  completed_posts_count integer NOT NULL DEFAULT 0,
  completed_tasks_count integer NOT NULL DEFAULT 0,
  completed_quests_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (total_xp >= 0),
  CHECK (level >= 1),
  CHECK (completed_posts_count >= 0 AND completed_tasks_count >= 0 AND completed_quests_count >= 0)
);

INSERT INTO public.guild_progress(id) VALUES ('00000000-0000-0000-0000-000000000001'::uuid)
  ON CONFLICT (id) DO NOTHING;

GRANT SELECT ON public.guild_progress TO authenticated;
GRANT ALL ON public.guild_progress TO service_role;
ALTER TABLE public.guild_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Approved members can view guild progress" ON public.guild_progress;
CREATE POLICY "Approved members can view guild progress" ON public.guild_progress
  FOR SELECT TO authenticated
  USING (public.is_approved(auth.uid()));

DROP POLICY IF EXISTS "Deny client writes on guild_progress" ON public.guild_progress;
CREATE POLICY "Deny client writes on guild_progress" ON public.guild_progress
  AS RESTRICTIVE FOR ALL TO authenticated, anon USING (false) WITH CHECK (false);

DROP TRIGGER IF EXISTS trg_guild_progress_updated_at ON public.guild_progress;
CREATE TRIGGER trg_guild_progress_updated_at BEFORE UPDATE ON public.guild_progress
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 4) posts: autoria segura e marcadores de XP
ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS created_by uuid,
  ADD COLUMN IF NOT EXISTS completed_by_id uuid,
  ADD COLUMN IF NOT EXISTS is_system_generated boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS xp_creation_awarded_at timestamptz,
  ADD COLUMN IF NOT EXISTS xp_completion_awarded_at timestamptz;

-- Backfill created_by a partir de updated_by (display_name/email)
UPDATE public.posts p SET created_by = pr.id
  FROM public.profiles pr
 WHERE p.created_by IS NULL
   AND p.updated_by IS NOT NULL
   AND (lower(pr.display_name) = lower(p.updated_by) OR lower(pr.email) = lower(p.updated_by));

CREATE INDEX IF NOT EXISTS idx_posts_created_by ON public.posts(created_by);
CREATE INDEX IF NOT EXISTS idx_posts_completed_by_id ON public.posts(completed_by_id);

-- 5) quests: recompensas segmentadas
ALTER TABLE public.quests
  ADD COLUMN IF NOT EXISTS personal_xp_reward integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS guild_xp_reward integer NOT NULL DEFAULT 0;

DO $$ BEGIN
  ALTER TABLE public.quests ADD CONSTRAINT quests_rewards_nonneg CHECK (personal_xp_reward >= 0 AND guild_xp_reward >= 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Backfill: mover xp_reward legado para personal ou guild conforme scope
UPDATE public.quests
   SET personal_xp_reward = CASE WHEN scope = 'individual' OR scope IS NULL THEN COALESCE(xp_reward,0) ELSE 0 END,
       guild_xp_reward = CASE WHEN scope = 'guild' THEN COALESCE(xp_reward,0) ELSE 0 END
 WHERE personal_xp_reward = 0 AND guild_xp_reward = 0 AND COALESCE(xp_reward,0) > 0;

-- 6) Funções de nível
CREATE OR REPLACE FUNCTION public.calc_user_level(_xp integer)
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path='public' AS $$
  -- Fórmula: xp p/ nível N = 100 * N * (N-1) / 2. Nível = maior N onde xp >= threshold.
  SELECT GREATEST(1, floor((1 + sqrt(1 + (8.0 * GREATEST(_xp,0)) / 100)) / 2)::int)
$$;

CREATE OR REPLACE FUNCTION public.calc_guild_level(_xp integer)
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path='public' AS $$
  SELECT GREATEST(1, floor((1 + sqrt(1 + (8.0 * GREATEST(_xp,0)) / 500)) / 2)::int)
$$;

-- 7) Função central segura de XP
CREATE OR REPLACE FUNCTION public.award_gamification_event(
  _event_type text,
  _actor_user_id uuid,
  _recipient_user_id uuid,
  _personal_xp integer,
  _guild_xp integer,
  _reference_type text,
  _reference_id uuid,
  _idempotency_key text,
  _metadata jsonb
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='public' AS $$
DECLARE
  v_inserted boolean := false;
  v_today date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_new_total integer;
  v_new_guild_total integer;
BEGIN
  IF _event_type IS NULL OR _event_type NOT IN (
    'daily_login','post_created','post_completed','guild_task_completed',
    'individual_quest_completed','guild_quest_completed','streak_bonus','manual_adjustment'
  ) THEN
    RAISE EXCEPTION 'Invalid event_type: %', _event_type USING ERRCODE='22023';
  END IF;
  IF _idempotency_key IS NULL OR length(_idempotency_key)=0 THEN
    RAISE EXCEPTION 'idempotency_key required' USING ERRCODE='22023';
  END IF;
  IF COALESCE(_personal_xp,0) < 0 OR COALESCE(_guild_xp,0) < 0 THEN
    RAISE EXCEPTION 'Negative XP not allowed' USING ERRCODE='22023';
  END IF;
  IF COALESCE(_personal_xp,0) = 0 AND COALESCE(_guild_xp,0) = 0 THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'zero_xp');
  END IF;

  -- Garante linha em user_xp p/ recipient
  IF _recipient_user_id IS NOT NULL THEN
    INSERT INTO public.user_xp(user_id) VALUES (_recipient_user_id) ON CONFLICT DO NOTHING;
  END IF;

  BEGIN
    INSERT INTO public.user_xp_events(
      user_id, recipient_user_id, event_type, xp_amount, guild_xp,
      reference_type, reference_id, event_date, idempotency_key, metadata
    ) VALUES (
      COALESCE(_recipient_user_id, _actor_user_id),
      _recipient_user_id,
      _event_type,
      COALESCE(_personal_xp,0),
      COALESCE(_guild_xp,0),
      _reference_type, _reference_id, v_today,
      _idempotency_key,
      COALESCE(_metadata,'{}'::jsonb)
    );
    v_inserted := true;
  EXCEPTION WHEN unique_violation THEN
    v_inserted := false;
  END;

  IF NOT v_inserted THEN
    RETURN jsonb_build_object('awarded', false, 'already_awarded', true);
  END IF;

  IF _recipient_user_id IS NOT NULL AND COALESCE(_personal_xp,0) > 0 THEN
    UPDATE public.user_xp
       SET total_xp = total_xp + _personal_xp,
           level = public.calc_user_level(total_xp + _personal_xp),
           posts_created_count = posts_created_count + CASE WHEN _event_type='post_created' THEN 1 ELSE 0 END,
           posts_completed_count = posts_completed_count + CASE WHEN _event_type='post_completed' THEN 1 ELSE 0 END,
           guild_tasks_completed_count = guild_tasks_completed_count + CASE WHEN _event_type='guild_task_completed' THEN 1 ELSE 0 END,
           quests_completed_count = quests_completed_count + CASE WHEN _event_type IN ('individual_quest_completed','guild_quest_completed') THEN 1 ELSE 0 END
     WHERE user_id = _recipient_user_id
     RETURNING total_xp INTO v_new_total;
  END IF;

  IF COALESCE(_guild_xp,0) > 0 THEN
    UPDATE public.guild_progress
       SET total_xp = total_xp + _guild_xp,
           level = public.calc_guild_level(total_xp + _guild_xp),
           completed_posts_count = completed_posts_count + CASE WHEN _event_type='post_completed' THEN 1 ELSE 0 END,
           completed_tasks_count = completed_tasks_count + CASE WHEN _event_type='guild_task_completed' THEN 1 ELSE 0 END,
           completed_quests_count = completed_quests_count + CASE WHEN _event_type='guild_quest_completed' THEN 1 ELSE 0 END
     WHERE id = '00000000-0000-0000-0000-000000000001'::uuid
     RETURNING total_xp INTO v_new_guild_total;
  END IF;

  RETURN jsonb_build_object(
    'awarded', true,
    'personal_xp', COALESCE(_personal_xp,0),
    'guild_xp', COALESCE(_guild_xp,0),
    'personal_total', v_new_total,
    'guild_total', v_new_guild_total
  );
END; $$;

REVOKE EXECUTE ON FUNCTION public.award_gamification_event(text,uuid,uuid,integer,integer,text,uuid,text,jsonb) FROM PUBLIC, anon, authenticated;

-- 8) claim_daily_xp: 5 XP + level_progress
CREATE OR REPLACE FUNCTION public.claim_daily_xp()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='public' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_today date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_amount integer := 5;
  v_xp public.user_xp;
  v_res jsonb;
  v_awarded boolean := false;
  v_new_streak integer;
  v_cur_lvl_xp integer;
  v_next_lvl_xp integer;
  v_within integer;
  v_span integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE='42501'; END IF;

  INSERT INTO public.user_xp(user_id) VALUES (v_uid) ON CONFLICT DO NOTHING;

  v_res := public.award_gamification_event(
    'daily_login', v_uid, v_uid, v_amount, 0, 'daily', NULL,
    'daily_login:' || v_uid::text || ':' || v_today::text,
    jsonb_build_object('date', v_today)
  );
  v_awarded := COALESCE((v_res->>'awarded')::boolean, false);

  IF v_awarded THEN
    SELECT * INTO v_xp FROM public.user_xp WHERE user_id = v_uid FOR UPDATE;
    IF v_xp.last_daily_reward_date = v_today - INTERVAL '1 day' THEN
      v_new_streak := v_xp.current_streak + 1;
    ELSIF v_xp.last_daily_reward_date = v_today THEN
      v_new_streak := v_xp.current_streak;
    ELSE
      v_new_streak := 1;
    END IF;
    UPDATE public.user_xp SET
      current_streak = v_new_streak,
      longest_streak = GREATEST(longest_streak, v_new_streak),
      last_daily_reward_date = v_today
    WHERE user_id = v_uid RETURNING * INTO v_xp;

    -- Bônus por streak múltiplo de 7 (evento separado, idempotente)
    IF v_new_streak > 0 AND v_new_streak % 7 = 0 THEN
      PERFORM public.award_gamification_event(
        'streak_bonus', v_uid, v_uid, 20, 0, 'streak', NULL,
        'streak_bonus:' || v_uid::text || ':' || v_new_streak::text,
        jsonb_build_object('streak', v_new_streak)
      );
      SELECT * INTO v_xp FROM public.user_xp WHERE user_id = v_uid;
    END IF;
  ELSE
    SELECT * INTO v_xp FROM public.user_xp WHERE user_id = v_uid;
  END IF;

  v_cur_lvl_xp := 100 * v_xp.level * (v_xp.level - 1) / 2;
  v_next_lvl_xp := 100 * (v_xp.level + 1) * v_xp.level / 2;
  v_within := v_xp.total_xp - v_cur_lvl_xp;
  v_span := GREATEST(1, v_next_lvl_xp - v_cur_lvl_xp);

  RETURN jsonb_build_object(
    'awarded', v_awarded,
    'already_claimed', NOT v_awarded,
    'xp_awarded', CASE WHEN v_awarded THEN v_amount ELSE 0 END,
    'total_xp', v_xp.total_xp,
    'level', v_xp.level,
    'current_streak', v_xp.current_streak,
    'longest_streak', v_xp.longest_streak,
    'current_level_xp', v_cur_lvl_xp,
    'next_level_xp', v_next_lvl_xp,
    'level_progress', ROUND((v_within::numeric / v_span::numeric)::numeric, 4)
  );
END; $$;

REVOKE EXECUTE ON FUNCTION public.claim_daily_xp() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_daily_xp() TO authenticated;

-- 9) RPC: award_post_creation_xp — cap diário de 100 XP
CREATE OR REPLACE FUNCTION public.award_post_creation_xp(_post_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='public' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_today date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_post public.posts;
  v_daily_total integer;
  v_res jsonb;
  v_cap integer := 100;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE='42501'; END IF;
  SELECT * INTO v_post FROM public.posts WHERE id = _post_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Post not found' USING ERRCODE='02000'; END IF;
  IF v_post.is_system_generated THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'system_generated');
  END IF;
  IF v_post.xp_creation_awarded_at IS NOT NULL THEN
    RETURN jsonb_build_object('awarded', false, 'already_awarded', true);
  END IF;
  -- Autoria: se created_by nulo, define agora como o autenticado
  IF v_post.created_by IS NULL THEN
    UPDATE public.posts SET created_by = v_uid WHERE id = _post_id AND created_by IS NULL;
    v_post.created_by := v_uid;
  END IF;
  IF v_post.created_by <> v_uid THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'not_author');
  END IF;

  SELECT COALESCE(SUM(xp_amount),0) INTO v_daily_total
    FROM public.user_xp_events
   WHERE recipient_user_id = v_uid
     AND event_type = 'post_created'
     AND event_date = v_today;

  IF v_daily_total >= v_cap THEN
    RETURN jsonb_build_object('awarded', false, 'cap_reached', true, 'daily_total', v_daily_total);
  END IF;

  v_res := public.award_gamification_event(
    'post_created', v_uid, v_uid, 10, 0, 'post', _post_id,
    'post_created:' || _post_id::text,
    jsonb_build_object('title', v_post.title)
  );

  IF COALESCE((v_res->>'awarded')::boolean, false) THEN
    UPDATE public.posts SET xp_creation_awarded_at = now() WHERE id = _post_id;
  END IF;

  RETURN v_res;
END; $$;

REVOKE EXECUTE ON FUNCTION public.award_post_creation_xp(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.award_post_creation_xp(uuid) TO authenticated;

-- 10) RPC: complete_post — +20 pessoal / +10 guilda idempotente
CREATE OR REPLACE FUNCTION public.complete_post(_post_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='public' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_post public.posts;
  v_res jsonb;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE='42501'; END IF;
  SELECT * INTO v_post FROM public.posts WHERE id = _post_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Post not found' USING ERRCODE='02000'; END IF;

  IF v_post.xp_completion_awarded_at IS NOT NULL THEN
    RETURN jsonb_build_object('awarded', false, 'already_awarded', true);
  END IF;

  UPDATE public.posts SET
    status = 'finalizado',
    completed = true,
    completed_at = COALESCE(completed_at, now()),
    completed_by_id = COALESCE(completed_by_id, v_uid)
  WHERE id = _post_id;

  v_res := public.award_gamification_event(
    'post_completed', v_uid, v_uid, 20, 10, 'post', _post_id,
    'post_completed:' || _post_id::text,
    jsonb_build_object('title', v_post.title)
  );

  IF COALESCE((v_res->>'awarded')::boolean, false) THEN
    UPDATE public.posts SET xp_completion_awarded_at = now() WHERE id = _post_id;
  END IF;

  RETURN v_res;
END; $$;

REVOKE EXECUTE ON FUNCTION public.complete_post(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_post(uuid) TO authenticated;

-- 11) Trigger de guild_tasks: 15 pessoal + 10 guilda, via função central
CREATE OR REPLACE FUNCTION public.trg_xp_on_guild_task_completed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='public' AS $$
BEGIN
  IF NEW.status = 'completed'
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status)
     AND NEW.assigned_to IS NOT NULL THEN
    PERFORM public.award_gamification_event(
      'guild_task_completed', auth.uid(), NEW.assigned_to, 15, 10, 'guild_task', NEW.id,
      'guild_task_completed:' || NEW.id::text,
      jsonb_build_object('priority', NEW.priority, 'title', NEW.title)
    );
  END IF;
  RETURN NEW;
END; $$;

-- 12) claim_quest_reward: usa personal_xp_reward/guild_xp_reward via função central
CREATE OR REPLACE FUNCTION public.claim_quest_reward(_quest_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='public' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_progress public.user_quest_progress;
  v_quest public.quests;
  v_res jsonb;
  v_event_type text;
  v_personal integer;
  v_guild integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE='42501'; END IF;
  SELECT * INTO v_quest FROM public.quests WHERE id = _quest_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Quest not found' USING ERRCODE='02000'; END IF;
  IF v_quest.status <> 'active' THEN RAISE EXCEPTION 'Quest not active' USING ERRCODE='42501'; END IF;
  IF v_quest.ends_at IS NOT NULL AND v_quest.ends_at < now() THEN
    RAISE EXCEPTION 'Quest expired' USING ERRCODE='42501';
  END IF;

  SELECT * INTO v_progress FROM public.user_quest_progress
    WHERE quest_id = _quest_id AND user_id = v_uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'No progress yet' USING ERRCODE='02000'; END IF;
  IF v_progress.status = 'claimed' OR v_progress.claimed_at IS NOT NULL THEN
    RETURN jsonb_build_object('awarded', false, 'already_claimed', true, 'xp_awarded', 0);
  END IF;
  IF v_progress.current_value < v_progress.target_value THEN
    RAISE EXCEPTION 'Quest not completed yet' USING ERRCODE='42501';
  END IF;

  IF v_quest.scope = 'guild' THEN
    v_event_type := 'guild_quest_completed';
    v_personal := 0;
    v_guild := COALESCE(v_quest.guild_xp_reward, v_quest.xp_reward, 0);
  ELSE
    v_event_type := 'individual_quest_completed';
    v_personal := COALESCE(v_quest.personal_xp_reward, v_quest.xp_reward, 0);
    v_guild := COALESCE(v_quest.guild_xp_reward, 0);
  END IF;

  v_res := public.award_gamification_event(
    v_event_type, v_uid,
    CASE WHEN v_personal > 0 THEN v_uid ELSE NULL END,
    v_personal, v_guild, 'quest', _quest_id,
    v_event_type || ':' || _quest_id::text || ':' || v_uid::text,
    jsonb_build_object('quest_title', v_quest.title, 'quest_type', v_quest.quest_type, 'scope', v_quest.scope)
  );

  PERFORM set_config('app.claim_ctx', 'quest_claim', true);
  UPDATE public.user_quest_progress
    SET status = 'claimed', claimed_at = now(),
        completed_at = COALESCE(completed_at, now())
    WHERE id = v_progress.id;
  PERFORM set_config('app.claim_ctx', '', true);

  RETURN v_res || jsonb_build_object('xp_awarded', v_personal + v_guild);
END; $$;

REVOKE EXECUTE ON FUNCTION public.claim_quest_reward(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_quest_reward(uuid) TO authenticated;

-- 13) Realtime para guild_progress
ALTER PUBLICATION supabase_realtime ADD TABLE public.guild_progress;
