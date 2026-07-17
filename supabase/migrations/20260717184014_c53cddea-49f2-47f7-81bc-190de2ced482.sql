
-- XP grant when a guild task is completed
CREATE OR REPLACE FUNCTION public.trg_xp_on_guild_task_completed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_amount integer;
BEGIN
  IF NEW.status = 'completed' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status) THEN
    v_amount := CASE NEW.priority
      WHEN 'urgent' THEN 50
      WHEN 'high' THEN 30
      WHEN 'normal' THEN 20
      WHEN 'low' THEN 10
      ELSE 20
    END;
    -- Upsert user_xp row
    INSERT INTO public.user_xp(user_id) VALUES (NEW.assigned_to)
      ON CONFLICT (user_id) DO NOTHING;
    -- Log event
    INSERT INTO public.user_xp_events(user_id, event_type, xp_amount, reference_type, reference_id, metadata)
    VALUES (NEW.assigned_to, 'guild_task_completed', v_amount, 'guild_task', NEW.id,
            jsonb_build_object('priority', NEW.priority, 'title', NEW.title));
    -- Increment totals + recompute level
    UPDATE public.user_xp
      SET total_xp = total_xp + v_amount,
          level = public.calc_xp_level(total_xp + v_amount)
    WHERE user_id = NEW.assigned_to;
  END IF;
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_guild_tasks_xp_on_complete
  AFTER INSERT OR UPDATE OF status ON public.guild_tasks
  FOR EACH ROW EXECUTE FUNCTION public.trg_xp_on_guild_task_completed();
