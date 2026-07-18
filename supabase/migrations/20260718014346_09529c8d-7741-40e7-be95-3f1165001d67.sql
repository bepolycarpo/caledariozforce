
-- Idempotência: uma tarefa da Guilda só pode conceder XP de conclusão UMA vez.
CREATE UNIQUE INDEX IF NOT EXISTS user_xp_events_guild_task_completed_unique
  ON public.user_xp_events(reference_id)
  WHERE event_type = 'guild_task_completed' AND reference_type = 'guild_task';

-- Reescreve o trigger para respeitar a idempotência.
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

    v_amount := CASE NEW.priority
      WHEN 'urgent' THEN 50
      WHEN 'high' THEN 30
      WHEN 'normal' THEN 20
      WHEN 'low' THEN 10
      ELSE 20
    END;

    INSERT INTO public.user_xp(user_id) VALUES (NEW.assigned_to)
      ON CONFLICT (user_id) DO NOTHING;

    -- Idempotente: se já existe evento para esta tarefa, não credita de novo.
    INSERT INTO public.user_xp_events(
      user_id, event_type, xp_amount, reference_type, reference_id, metadata
    ) VALUES (
      NEW.assigned_to, 'guild_task_completed', v_amount, 'guild_task', NEW.id,
      jsonb_build_object('priority', NEW.priority, 'title', NEW.title)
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
