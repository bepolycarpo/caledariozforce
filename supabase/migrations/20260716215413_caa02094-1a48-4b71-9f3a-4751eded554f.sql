
-- 1. Due date on missions
ALTER TABLE public.rpg_missions ADD COLUMN IF NOT EXISTS due_date timestamptz;

-- 2. Persistent silence table
CREATE TABLE IF NOT EXISTS public.rpg_mission_silences (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mission_id uuid NOT NULL REFERENCES public.rpg_missions(id) ON DELETE CASCADE,
  until timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, mission_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rpg_mission_silences TO authenticated;
GRANT ALL ON public.rpg_mission_silences TO service_role;
ALTER TABLE public.rpg_mission_silences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own mission silences" ON public.rpg_mission_silences;
CREATE POLICY "Users manage own mission silences"
  ON public.rpg_mission_silences
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 3. Notification preference toggle
ALTER TABLE public.notification_preferences
  ADD COLUMN IF NOT EXISTS notify_guild_mission boolean NOT NULL DEFAULT true;

-- 4. Push trigger on new missions
CREATE OR REPLACE FUNCTION public.trg_push_new_mission()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT p.id
      FROM public.profiles p
     WHERE p.approved = true
       AND (NEW.created_by IS NULL OR p.id <> NEW.created_by)
  LOOP
    PERFORM public.push_dispatch(jsonb_build_object(
      'title', 'Alerta ZFORCE — Guilda',
      'body',  'Nova missão da guilda: ' || NEW.title,
      'url',   '/',
      'tag',   'zforce-mission-' || NEW.id::text,
      'onlyUserId', r.id,
      'prefKey', 'notify_guild_mission'
    ));
  END LOOP;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS rpg_missions_push_new ON public.rpg_missions;
CREATE TRIGGER rpg_missions_push_new
  AFTER INSERT ON public.rpg_missions
  FOR EACH ROW EXECUTE FUNCTION public.trg_push_new_mission();
