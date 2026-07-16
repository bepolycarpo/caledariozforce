-- 1) Backup dos status atuais antes da conversão
CREATE TABLE IF NOT EXISTS public.posts_status_backup (
  id uuid PRIMARY KEY,
  old_status text NOT NULL,
  backed_up_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.posts_status_backup TO authenticated;
GRANT ALL ON public.posts_status_backup TO service_role;
ALTER TABLE public.posts_status_backup ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can read status backup"
  ON public.posts_status_backup FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

INSERT INTO public.posts_status_backup(id, old_status)
SELECT id, status FROM public.posts
ON CONFLICT (id) DO NOTHING;

-- 2) Migração dos valores de status
UPDATE public.posts SET status = CASE status
  WHEN 'Ideia' THEN 'para_comecar'
  WHEN 'Roteiro' THEN 'para_comecar'
  WHEN 'Produção' THEN 'para_gravar'
  WHEN 'Editando' THEN 'para_editar'
  WHEN 'Edição finalizada' THEN 'para_revisar'
  WHEN 'Agendado' THEN 'programado'
  WHEN 'Publicado' THEN 'finalizado'
  ELSE status
END
WHERE status IN ('Ideia','Roteiro','Produção','Editando','Edição finalizada','Agendado','Publicado');

-- 3) Função de recálculo de nível (floor(sqrt(xp/100)) + 1)
CREATE OR REPLACE FUNCTION public.zforce_recalc_level(_xp integer)
RETURNS integer
LANGUAGE sql IMMUTABLE
AS $$ SELECT GREATEST(1, floor(sqrt(GREATEST(_xp,0)::numeric / 100))::int + 1) $$;

-- 4) Concede XP a uma ficha (cria uma se não existir para o user)
CREATE OR REPLACE FUNCTION public.zforce_grant_xp(_user_id uuid, _amount integer, _reason text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_sheet_id uuid; v_xp integer;
BEGIN
  IF _user_id IS NULL OR _amount IS NULL OR _amount <= 0 THEN RETURN; END IF;
  SELECT id, xp INTO v_sheet_id, v_xp FROM public.rpg_character_sheets
    WHERE user_id = _user_id ORDER BY created_at ASC LIMIT 1;
  IF v_sheet_id IS NULL THEN
    INSERT INTO public.rpg_character_sheets(user_id, xp, level)
      VALUES (_user_id, _amount, public.zforce_recalc_level(_amount))
      RETURNING id INTO v_sheet_id;
  ELSE
    UPDATE public.rpg_character_sheets
      SET xp = COALESCE(v_xp,0) + _amount,
          level = public.zforce_recalc_level(COALESCE(v_xp,0) + _amount),
          updated_at = now()
      WHERE id = v_sheet_id;
  END IF;
END; $$;

-- 5) Trigger de XP em posts (quando vira "finalizado")
CREATE OR REPLACE FUNCTION public.trg_xp_on_post_finalizado()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid;
BEGIN
  IF NEW.status = 'finalizado' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status) THEN
    IF NEW.updated_by IS NOT NULL AND length(trim(NEW.updated_by)) > 0 THEN
      SELECT id INTO v_uid FROM public.profiles
        WHERE lower(display_name) = lower(NEW.updated_by) OR lower(email) = lower(NEW.updated_by)
        LIMIT 1;
      IF v_uid IS NOT NULL THEN PERFORM public.zforce_grant_xp(v_uid, 10, 'post_finalizado:'||NEW.id); END IF;
    END IF;
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS zforce_xp_post_finalizado ON public.posts;
CREATE TRIGGER zforce_xp_post_finalizado
  AFTER INSERT OR UPDATE OF status ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.trg_xp_on_post_finalizado();

-- 6) Trigger de XP em operations_missions (quando vira "done")
CREATE OR REPLACE FUNCTION public.trg_xp_on_operations_done()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_amount integer;
BEGIN
  IF NEW.status = 'done' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status) THEN
    v_amount := CASE NEW.complexity
      WHEN 'small' THEN 10
      WHEN 'medium' THEN 50
      WHEN 'large' THEN 100
      WHEN 'strategic' THEN 250
      ELSE 25
    END;
    IF NEW.completed_by IS NOT NULL THEN
      PERFORM public.zforce_grant_xp(NEW.completed_by, v_amount, 'operations_done:'||NEW.id);
    ELSIF NEW.owner_id IS NOT NULL THEN
      PERFORM public.zforce_grant_xp(NEW.owner_id, v_amount, 'operations_done:'||NEW.id);
    END IF;
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS zforce_xp_operations_done ON public.operations_missions;
CREATE TRIGGER zforce_xp_operations_done
  AFTER INSERT OR UPDATE OF status ON public.operations_missions
  FOR EACH ROW EXECUTE FUNCTION public.trg_xp_on_operations_done();