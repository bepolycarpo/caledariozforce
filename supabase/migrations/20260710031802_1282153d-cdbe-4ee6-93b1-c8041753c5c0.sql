
-- 1) Preferências de notificação
CREATE TABLE public.notification_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  notify_chat_message boolean NOT NULL DEFAULT true,
  notify_task_assigned boolean NOT NULL DEFAULT true,
  notify_post_assigned boolean NOT NULL DEFAULT true,
  notify_post_upcoming boolean NOT NULL DEFAULT true,
  notify_post_late boolean NOT NULL DEFAULT true,
  notify_event_upcoming boolean NOT NULL DEFAULT true,
  notify_recording_upcoming boolean NOT NULL DEFAULT true,
  notify_daily_pending boolean NOT NULL DEFAULT true,
  notify_review_submitted boolean NOT NULL DEFAULT true,
  notify_review_decided boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.notification_preferences TO authenticated;
GRANT ALL ON public.notification_preferences TO service_role;

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own prefs select" ON public.notification_preferences
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own prefs insert" ON public.notification_preferences
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own prefs update" ON public.notification_preferences
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own prefs delete" ON public.notification_preferences
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TRIGGER trg_notification_preferences_updated
  BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2) Colunas anti-duplicação
ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS push_upcoming_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS push_late_sent_at timestamptz;

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS push_upcoming_sent_at timestamptz;

ALTER TABLE public.podcasts
  ADD COLUMN IF NOT EXISTS push_recording_sent_at timestamptz;

ALTER TABLE public.daily_items
  ADD COLUMN IF NOT EXISTS push_pending_sent_at timestamptz;

-- 3) Helper: dispara HTTP para send-web-push (usa vault)
CREATE OR REPLACE FUNCTION public.push_dispatch(payload jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_key text;
BEGIN
  SELECT decrypted_secret INTO v_key
    FROM vault.decrypted_secrets WHERE name = 'email_queue_service_role_key';
  IF v_key IS NULL THEN
    RAISE WARNING 'push_dispatch: service role key not in vault';
    RETURN;
  END IF;
  PERFORM net.http_post(
    url := 'https://dbdegsgglguswgfqvdfd.supabase.co/functions/v1/send-web-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_key
    ),
    body := payload
  );
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'push_dispatch failed: %', SQLERRM;
END;
$$;

-- 4) Trigger: nova mensagem no chat
CREATE OR REPLACE FUNCTION public.trg_push_new_message()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT user_id FROM public.conversation_participants
    WHERE conversation_id = NEW.conversation_id AND user_id <> NEW.sender_id
  LOOP
    PERFORM public.push_dispatch(jsonb_build_object(
      'title', 'Alerta ZFORCE',
      'body', 'Alerta ZFORCE: nova mensagem recebida.',
      'url', '/mensagens',
      'tag', 'zforce-chat-' || NEW.conversation_id::text,
      'onlyUserId', r.user_id,
      'prefKey', 'notify_chat_message'
    ));
  END LOOP;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_messages_push ON public.messages;
CREATE TRIGGER trg_messages_push AFTER INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION public.trg_push_new_message();

-- 5) Trigger: tarefa (daily_item) atribuída
CREATE OR REPLACE FUNCTION public.trg_push_task_assigned()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.owner_id IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NEW.owner_id IS NOT DISTINCT FROM OLD.owner_id THEN
    RETURN NEW;
  END IF;
  PERFORM public.push_dispatch(jsonb_build_object(
    'title', 'Alerta ZFORCE',
    'body', 'Alerta ZFORCE: você recebeu uma nova tarefa.',
    'url', '/dia-a-dia',
    'tag', 'zforce-task-' || NEW.id::text,
    'onlyUserId', NEW.owner_id,
    'prefKey', 'notify_task_assigned'
  ));
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_daily_items_push_assigned ON public.daily_items;
CREATE TRIGGER trg_daily_items_push_assigned
AFTER INSERT OR UPDATE OF owner_id ON public.daily_items
FOR EACH ROW EXECUTE FUNCTION public.trg_push_task_assigned();

-- 6) Trigger: post atribuído + revisão + decisão
CREATE OR REPLACE FUNCTION public.trg_push_post_events()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_owner_id uuid;
  v_admin record;
BEGIN
  -- resolver owner (texto) -> user_id via display_name/email
  IF NEW.owner IS NOT NULL AND length(trim(NEW.owner)) > 0 THEN
    SELECT id INTO v_owner_id FROM public.profiles
      WHERE lower(display_name) = lower(NEW.owner) OR lower(email) = lower(NEW.owner)
      LIMIT 1;
  END IF;

  -- Post atribuído (mudou owner ou inserção com owner)
  IF v_owner_id IS NOT NULL AND (
       TG_OP = 'INSERT' OR NEW.owner IS DISTINCT FROM OLD.owner
     ) THEN
    PERFORM public.push_dispatch(jsonb_build_object(
      'title','Alerta ZFORCE',
      'body','Alerta ZFORCE: novo conteúdo atribuído a você.',
      'url','/', 'tag','zforce-post-assigned-'||NEW.id::text,
      'onlyUserId', v_owner_id, 'prefKey','notify_post_assigned'
    ));
  END IF;

  -- Enviado p/ revisão (avisa admins)
  IF TG_OP = 'UPDATE' AND NEW.status = 'Revisão' AND OLD.status IS DISTINCT FROM NEW.status THEN
    FOR v_admin IN SELECT user_id FROM public.user_roles WHERE role = 'admin' LOOP
      PERFORM public.push_dispatch(jsonb_build_object(
        'title','Alerta ZFORCE',
        'body','Alerta ZFORCE: conteúdo enviado para revisão.',
        'url','/', 'tag','zforce-post-review-'||NEW.id::text,
        'onlyUserId', v_admin.user_id, 'prefKey','notify_review_submitted'
      ));
    END LOOP;
  END IF;

  -- Aprovado / Alteração solicitada (avisa dono)
  IF TG_OP = 'UPDATE' AND v_owner_id IS NOT NULL
     AND NEW.status IN ('Aprovado','Alteração solicitada')
     AND OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM public.push_dispatch(jsonb_build_object(
      'title','Alerta ZFORCE',
      'body', CASE WHEN NEW.status='Aprovado'
                THEN 'Alerta ZFORCE: conteúdo aprovado.'
                ELSE 'Alerta ZFORCE: alteração solicitada em um conteúdo.' END,
      'url','/', 'tag','zforce-post-decision-'||NEW.id::text,
      'onlyUserId', v_owner_id, 'prefKey','notify_review_decided'
    ));
  END IF;

  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_posts_push_events ON public.posts;
CREATE TRIGGER trg_posts_push_events
AFTER INSERT OR UPDATE OF owner, status ON public.posts
FOR EACH ROW EXECUTE FUNCTION public.trg_push_post_events();

-- 7) Cron para varredura de eventos por tempo
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

DO $$
DECLARE v_key text;
BEGIN
  SELECT decrypted_secret INTO v_key FROM vault.decrypted_secrets WHERE name = 'email_queue_service_role_key';
  IF v_key IS NULL THEN
    RAISE NOTICE 'skip cron: no vault key';
    RETURN;
  END IF;

  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'zforce-push-scheduled') THEN
    PERFORM cron.unschedule('zforce-push-scheduled');
  END IF;

  PERFORM cron.schedule(
    'zforce-push-scheduled',
    '*/5 * * * *',
    format($cron$
      SELECT net.http_post(
        url := 'https://dbdegsgglguswgfqvdfd.supabase.co/functions/v1/send-push-scheduled',
        headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer %s'),
        body := '{}'::jsonb
      );
    $cron$, v_key)
  );
END $$;
