
ALTER TABLE public.quests ADD COLUMN IF NOT EXISTS slug text;
DROP INDEX IF EXISTS public.quests_slug_key;
ALTER TABLE public.quests DROP CONSTRAINT IF EXISTS quests_slug_unique;
ALTER TABLE public.quests ADD CONSTRAINT quests_slug_unique UNIQUE (slug);

ALTER TABLE public.user_quest_progress ADD COLUMN IF NOT EXISTS instance_key text NOT NULL DEFAULT '';
DROP INDEX IF EXISTS public.uqp_quest_user_instance_key;
ALTER TABLE public.user_quest_progress DROP CONSTRAINT IF EXISTS uqp_quest_user_instance_unique;
ALTER TABLE public.user_quest_progress ADD CONSTRAINT uqp_quest_user_instance_unique UNIQUE (quest_id, user_id, instance_key);

CREATE TABLE IF NOT EXISTS public.quest_progress_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quest_id uuid NOT NULL REFERENCES public.quests(id) ON DELETE CASCADE,
  instance_key text NOT NULL,
  source_event_id uuid NOT NULL REFERENCES public.user_xp_events(id) ON DELETE CASCADE,
  user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT quest_progress_events_unique UNIQUE (quest_id, instance_key, source_event_id)
);
GRANT SELECT ON public.quest_progress_events TO authenticated;
GRANT ALL ON public.quest_progress_events TO service_role;
ALTER TABLE public.quest_progress_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "qpe_no_client_writes" ON public.quest_progress_events;
CREATE POLICY "qpe_no_client_writes" ON public.quest_progress_events
  FOR ALL USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS uqp_insert_own ON public.user_quest_progress;
DROP POLICY IF EXISTS uqp_update_own_limited ON public.user_quest_progress;
DROP POLICY IF EXISTS "uqp_deny_client_writes" ON public.user_quest_progress;
CREATE POLICY "uqp_deny_client_writes" ON public.user_quest_progress
  FOR ALL USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS uqp_select_own_or_master_guild ON public.user_quest_progress;
DROP POLICY IF EXISTS "uqp_select_own_or_guild_or_master" ON public.user_quest_progress;
CREATE POLICY "uqp_select_own_or_guild_or_master" ON public.user_quest_progress
  FOR SELECT USING (
    user_id = auth.uid()
    OR has_role(auth.uid(),'master'::app_role)
    OR has_role(auth.uid(),'admin'::app_role)
    OR (
      is_approved(auth.uid())
      AND EXISTS (
        SELECT 1 FROM public.quests q
        WHERE q.id = user_quest_progress.quest_id AND q.scope = 'guild'
      )
    )
  );

CREATE OR REPLACE FUNCTION public.quest_instance_key(_quest_type text, _at timestamptz DEFAULT now())
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE _quest_type
    WHEN 'daily' THEN 'daily:' || to_char((_at AT TIME ZONE 'America/Sao_Paulo')::date, 'YYYY-MM-DD')
    WHEN 'weekly' THEN 'weekly:' || to_char(date_trunc('week', (_at AT TIME ZONE 'America/Sao_Paulo')::timestamp)::date, 'IYYY-"W"IW')
    WHEN 'monthly' THEN 'monthly:' || to_char((_at AT TIME ZONE 'America/Sao_Paulo')::date, 'YYYY-MM')
    ELSE 'quest:' || COALESCE(_quest_type,'none')
  END
$$;

CREATE OR REPLACE FUNCTION public.process_quest_progress_for_event(_event_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_evt public.user_xp_events;
  v_quest public.quests;
  v_instance text;
  v_owner uuid;
  v_guild_owner constant uuid := '00000000-0000-0000-0000-000000000001';
  v_target_type text;
  v_now timestamptz := now();
BEGIN
  SELECT * INTO v_evt FROM public.user_xp_events WHERE id = _event_id;
  IF NOT FOUND THEN RETURN; END IF;
  v_target_type := v_evt.event_type;
  IF v_target_type NOT IN ('post_created','post_completed') THEN RETURN; END IF;

  FOR v_quest IN
    SELECT * FROM public.quests
     WHERE status = 'active' AND target_type = v_target_type
       AND (starts_at IS NULL OR starts_at <= v_now)
       AND (ends_at IS NULL OR ends_at >= v_now)
  LOOP
    v_instance := public.quest_instance_key(v_quest.quest_type, v_evt.created_at);
    IF v_quest.scope = 'guild' THEN
      v_owner := v_guild_owner;
    ELSE
      v_owner := COALESCE(v_evt.recipient_user_id, v_evt.user_id);
      IF v_owner IS NULL THEN CONTINUE; END IF;
    END IF;

    BEGIN
      INSERT INTO public.quest_progress_events(quest_id, instance_key, source_event_id, user_id)
      VALUES (v_quest.id, v_instance, v_evt.id, v_owner);
    EXCEPTION WHEN unique_violation THEN
      CONTINUE;
    END;

    INSERT INTO public.user_quest_progress(
      quest_id, user_id, instance_key, current_value, target_value, status, started_at
    ) VALUES (
      v_quest.id, v_owner, v_instance, LEAST(1, v_quest.target_value),
      v_quest.target_value,
      CASE WHEN 1 >= v_quest.target_value THEN 'completed' ELSE 'in_progress' END,
      v_now
    )
    ON CONFLICT (quest_id, user_id, instance_key) DO UPDATE
      SET current_value = LEAST(user_quest_progress.current_value + 1, EXCLUDED.target_value),
          status = CASE
            WHEN user_quest_progress.claimed_at IS NOT NULL THEN 'claimed'
            WHEN LEAST(user_quest_progress.current_value + 1, EXCLUDED.target_value) >= EXCLUDED.target_value THEN 'completed'
            ELSE 'in_progress'
          END,
          completed_at = CASE
            WHEN LEAST(user_quest_progress.current_value + 1, EXCLUDED.target_value) >= EXCLUDED.target_value
                 AND user_quest_progress.completed_at IS NULL
            THEN v_now
            ELSE user_quest_progress.completed_at
          END,
          updated_at = v_now;
  END LOOP;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'process_quest_progress_for_event(%) failed: %', _event_id, SQLERRM;
END; $$;

REVOKE EXECUTE ON FUNCTION public.process_quest_progress_for_event(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.process_quest_progress_for_event(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.process_quest_progress_for_event(uuid) FROM authenticated;

CREATE OR REPLACE FUNCTION public.trg_quest_progress_on_xp_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.process_quest_progress_for_event(NEW.id);
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS quest_progress_on_xp_event ON public.user_xp_events;
CREATE TRIGGER quest_progress_on_xp_event
  AFTER INSERT ON public.user_xp_events
  FOR EACH ROW EXECUTE FUNCTION public.trg_quest_progress_on_xp_event();

INSERT INTO public.quests (slug, title, description, quest_type, scope, status,
  target_type, target_value, xp_reward, personal_xp_reward, guild_xp_reward)
VALUES
  ('ritmo-de-producao', 'Ritmo de produção',
   'Crie cinco postagens válidas durante a semana.',
   'weekly', 'individual', 'active', 'post_created', 5, 30, 30, 0),
  ('fechando-ciclos', 'Fechando ciclos',
   'Conclua três postagens durante a semana.',
   'weekly', 'individual', 'active', 'post_completed', 3, 50, 50, 0),
  ('semana-produtiva', 'Semana produtiva',
   'A Guilda deve concluir quinze postagens durante a semana.',
   'weekly', 'guild', 'active', 'post_completed', 15, 100, 0, 100)
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  quest_type = EXCLUDED.quest_type,
  scope = EXCLUDED.scope,
  status = EXCLUDED.status,
  target_type = EXCLUDED.target_type,
  target_value = EXCLUDED.target_value,
  xp_reward = EXCLUDED.xp_reward,
  personal_xp_reward = EXCLUDED.personal_xp_reward,
  guild_xp_reward = EXCLUDED.guild_xp_reward,
  updated_at = now();
