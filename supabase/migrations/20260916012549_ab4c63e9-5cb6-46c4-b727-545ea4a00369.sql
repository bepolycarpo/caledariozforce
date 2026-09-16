CREATE TYPE public.checklist_priority AS ENUM ('low', 'normal', 'high', 'urgent');
CREATE TYPE public.checklist_status AS ENUM ('not_started', 'in_progress', 'waiting_response', 'delegated', 'blocked', 'completed');
CREATE TYPE public.checklist_recurrence AS ENUM ('none', 'daily', 'weekdays', 'weekly', 'monthly', 'custom');
CREATE TYPE public.checklist_block_reason AS ENUM ('creative_block', 'overload', 'missing_information', 'dependency', 'technical_issue', 'unavailability', 'other');

CREATE TABLE public.checklist_areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 80),
  description text,
  color text NOT NULL DEFAULT 'primary',
  icon text NOT NULL DEFAULT 'folder-check',
  position integer NOT NULL DEFAULT 0,
  is_archived boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (name)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.checklist_areas TO authenticated;
GRANT ALL ON public.checklist_areas TO service_role;
ALTER TABLE public.checklist_areas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Approved members read checklist areas" ON public.checklist_areas FOR SELECT TO authenticated USING (public.is_approved(auth.uid()));
CREATE POLICY "Approved members create checklist areas" ON public.checklist_areas FOR INSERT TO authenticated WITH CHECK (public.is_approved(auth.uid()) AND created_by = auth.uid());
CREATE POLICY "Approved members update checklist areas" ON public.checklist_areas FOR UPDATE TO authenticated USING (public.is_approved(auth.uid())) WITH CHECK (public.is_approved(auth.uid()));
CREATE POLICY "Approved members delete empty checklist areas" ON public.checklist_areas FOR DELETE TO authenticated USING (public.is_approved(auth.uid()));

CREATE TABLE public.checklist_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  area_id uuid NOT NULL REFERENCES public.checklist_areas(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 100),
  description text,
  position integer NOT NULL DEFAULT 0,
  is_archived boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (area_id, name)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.checklist_categories TO authenticated;
GRANT ALL ON public.checklist_categories TO service_role;
ALTER TABLE public.checklist_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Approved members read checklist categories" ON public.checklist_categories FOR SELECT TO authenticated USING (public.is_approved(auth.uid()));
CREATE POLICY "Approved members create checklist categories" ON public.checklist_categories FOR INSERT TO authenticated WITH CHECK (public.is_approved(auth.uid()) AND created_by = auth.uid());
CREATE POLICY "Approved members update checklist categories" ON public.checklist_categories FOR UPDATE TO authenticated USING (public.is_approved(auth.uid())) WITH CHECK (public.is_approved(auth.uid()));
CREATE POLICY "Approved members delete empty checklist categories" ON public.checklist_categories FOR DELETE TO authenticated USING (public.is_approved(auth.uid()));

CREATE TABLE public.team_checklists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.checklist_categories(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
  description text,
  position integer NOT NULL DEFAULT 0,
  is_archived boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (category_id, name)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_checklists TO authenticated;
GRANT ALL ON public.team_checklists TO service_role;
ALTER TABLE public.team_checklists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Approved members read team checklists" ON public.team_checklists FOR SELECT TO authenticated USING (public.is_approved(auth.uid()));
CREATE POLICY "Approved members create team checklists" ON public.team_checklists FOR INSERT TO authenticated WITH CHECK (public.is_approved(auth.uid()) AND created_by = auth.uid());
CREATE POLICY "Approved members update team checklists" ON public.team_checklists FOR UPDATE TO authenticated USING (public.is_approved(auth.uid())) WITH CHECK (public.is_approved(auth.uid()));
CREATE POLICY "Approved members delete empty team checklists" ON public.team_checklists FOR DELETE TO authenticated USING (public.is_approved(auth.uid()));

CREATE TABLE public.checklist_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checklist_id uuid NOT NULL REFERENCES public.team_checklists(id) ON DELETE RESTRICT,
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 200),
  description text,
  responsible_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  scheduled_date date NOT NULL DEFAULT CURRENT_DATE,
  scheduled_time time,
  time_slots time[] NOT NULL DEFAULT '{}',
  due_at timestamptz,
  priority public.checklist_priority NOT NULL DEFAULT 'normal',
  recurrence public.checklist_recurrence NOT NULL DEFAULT 'none',
  recurrence_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_recurrence_template boolean NOT NULL DEFAULT false,
  recurrence_template_id uuid REFERENCES public.checklist_tasks(id) ON DELETE CASCADE,
  status public.checklist_status NOT NULL DEFAULT 'not_started',
  note text,
  block_reason public.checklist_block_reason,
  block_reason_other text,
  needs_help boolean NOT NULL DEFAULT false,
  help_requested_from uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  delegated_reason text,
  completed_at timestamptz,
  completed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  position integer NOT NULL DEFAULT 0,
  is_archived boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT checklist_task_block_fields CHECK (
    (status <> 'blocked') OR block_reason IS NOT NULL
  ),
  CONSTRAINT checklist_task_help_fields CHECK (
    needs_help = false OR help_requested_from IS NOT NULL
  ),
  CONSTRAINT checklist_task_completed_fields CHECK (
    (status = 'completed' AND completed_at IS NOT NULL AND completed_by IS NOT NULL)
    OR (status <> 'completed' AND completed_at IS NULL AND completed_by IS NULL)
  ),
  CONSTRAINT checklist_task_occurrence_unique UNIQUE NULLS NOT DISTINCT (recurrence_template_id, scheduled_date, scheduled_time)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.checklist_tasks TO authenticated;
GRANT ALL ON public.checklist_tasks TO service_role;
ALTER TABLE public.checklist_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Approved members read checklist tasks" ON public.checklist_tasks FOR SELECT TO authenticated USING (public.is_approved(auth.uid()));
CREATE POLICY "Approved members create checklist tasks" ON public.checklist_tasks FOR INSERT TO authenticated WITH CHECK (public.is_approved(auth.uid()) AND created_by = auth.uid());
CREATE POLICY "Owners creators and admins update checklist tasks" ON public.checklist_tasks FOR UPDATE TO authenticated USING (public.is_approved(auth.uid()) AND (responsible_id = auth.uid() OR created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'))) WITH CHECK (public.is_approved(auth.uid()));
CREATE POLICY "Creators and admins delete checklist tasks" ON public.checklist_tasks FOR DELETE TO authenticated USING (public.is_approved(auth.uid()) AND (created_by = auth.uid() OR public.has_role(auth.uid(), 'admin')));

CREATE TABLE public.checklist_task_supporters (
  task_id uuid NOT NULL REFERENCES public.checklist_tasks(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  added_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (task_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.checklist_task_supporters TO authenticated;
GRANT ALL ON public.checklist_task_supporters TO service_role;
ALTER TABLE public.checklist_task_supporters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Approved members read task supporters" ON public.checklist_task_supporters FOR SELECT TO authenticated USING (public.is_approved(auth.uid()));
CREATE POLICY "Task editors manage supporters" ON public.checklist_task_supporters FOR INSERT TO authenticated WITH CHECK (public.is_approved(auth.uid()) AND added_by = auth.uid() AND EXISTS (SELECT 1 FROM public.checklist_tasks t WHERE t.id = task_id AND (t.responsible_id = auth.uid() OR t.created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'))));
CREATE POLICY "Task editors remove supporters" ON public.checklist_task_supporters FOR DELETE TO authenticated USING (public.is_approved(auth.uid()) AND EXISTS (SELECT 1 FROM public.checklist_tasks t WHERE t.id = task_id AND (t.responsible_id = auth.uid() OR t.created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'))));

CREATE TABLE public.checklist_task_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.checklist_tasks(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN ('created','responsible_changed','deadline_changed','status_changed','help_requested','delegated','completed','reopened','updated')),
  old_values jsonb NOT NULL DEFAULT '{}'::jsonb,
  new_values jsonb NOT NULL DEFAULT '{}'::jsonb,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.checklist_task_history TO authenticated;
GRANT ALL ON public.checklist_task_history TO service_role;
ALTER TABLE public.checklist_task_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Approved members read checklist history" ON public.checklist_task_history FOR SELECT TO authenticated USING (public.is_approved(auth.uid()));

CREATE INDEX checklist_categories_area_idx ON public.checklist_categories(area_id, position) WHERE NOT is_archived;
CREATE INDEX team_checklists_category_idx ON public.team_checklists(category_id, position) WHERE NOT is_archived;
CREATE INDEX checklist_tasks_day_idx ON public.checklist_tasks(scheduled_date, status, priority) WHERE NOT is_archived AND NOT is_recurrence_template;
CREATE INDEX checklist_tasks_responsible_idx ON public.checklist_tasks(responsible_id, scheduled_date) WHERE NOT is_archived AND NOT is_recurrence_template;
CREATE INDEX checklist_tasks_checklist_idx ON public.checklist_tasks(checklist_id, position);
CREATE INDEX checklist_history_task_idx ON public.checklist_task_history(task_id, created_at DESC);
CREATE INDEX checklist_supporters_user_idx ON public.checklist_task_supporters(user_id, task_id);

CREATE TRIGGER checklist_areas_updated_at BEFORE UPDATE ON public.checklist_areas FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER checklist_categories_updated_at BEFORE UPDATE ON public.checklist_categories FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER team_checklists_updated_at BEFORE UPDATE ON public.team_checklists FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER checklist_tasks_updated_at BEFORE UPDATE ON public.checklist_tasks FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.record_checklist_task_history()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_action text := 'updated';
  v_old jsonb := '{}'::jsonb;
  v_new jsonb := '{}'::jsonb;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.checklist_task_history(task_id, actor_id, action, new_values)
    VALUES (NEW.id, COALESCE(auth.uid(), NEW.created_by), 'created', jsonb_build_object('title', NEW.title, 'responsible_id', NEW.responsible_id, 'status', NEW.status, 'scheduled_date', NEW.scheduled_date, 'due_at', NEW.due_at));
    RETURN NEW;
  END IF;

  IF OLD.responsible_id IS DISTINCT FROM NEW.responsible_id THEN
    v_action := CASE WHEN NEW.status = 'delegated' THEN 'delegated' ELSE 'responsible_changed' END;
    v_old := jsonb_build_object('responsible_id', OLD.responsible_id);
    v_new := jsonb_build_object('responsible_id', NEW.responsible_id, 'reason', NEW.delegated_reason);
  ELSIF OLD.due_at IS DISTINCT FROM NEW.due_at OR OLD.scheduled_date IS DISTINCT FROM NEW.scheduled_date THEN
    v_action := 'deadline_changed';
    v_old := jsonb_build_object('scheduled_date', OLD.scheduled_date, 'due_at', OLD.due_at);
    v_new := jsonb_build_object('scheduled_date', NEW.scheduled_date, 'due_at', NEW.due_at);
  ELSIF OLD.status IS DISTINCT FROM NEW.status THEN
    v_action := CASE
      WHEN NEW.status = 'completed' THEN 'completed'
      WHEN OLD.status = 'completed' THEN 'reopened'
      ELSE 'status_changed'
    END;
    v_old := jsonb_build_object('status', OLD.status);
    v_new := jsonb_build_object('status', NEW.status, 'block_reason', NEW.block_reason);
  ELSIF OLD.needs_help IS DISTINCT FROM NEW.needs_help OR OLD.help_requested_from IS DISTINCT FROM NEW.help_requested_from THEN
    v_action := 'help_requested';
    v_old := jsonb_build_object('needs_help', OLD.needs_help, 'help_requested_from', OLD.help_requested_from);
    v_new := jsonb_build_object('needs_help', NEW.needs_help, 'help_requested_from', NEW.help_requested_from);
  ELSE
    v_old := to_jsonb(OLD) - ARRAY['updated_at','created_at'];
    v_new := to_jsonb(NEW) - ARRAY['updated_at','created_at'];
  END IF;

  INSERT INTO public.checklist_task_history(task_id, actor_id, action, old_values, new_values, note)
  VALUES (NEW.id, auth.uid(), v_action, v_old, v_new, NEW.note);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.record_checklist_task_history() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_checklist_task_history() TO service_role;
CREATE TRIGGER checklist_task_history_trigger AFTER INSERT OR UPDATE ON public.checklist_tasks FOR EACH ROW EXECUTE FUNCTION public.record_checklist_task_history();

CREATE OR REPLACE FUNCTION public.set_checklist_task_status(_task_id uuid, _status public.checklist_status, _note text DEFAULT NULL, _block_reason public.checklist_block_reason DEFAULT NULL, _block_reason_other text DEFAULT NULL, _needs_help boolean DEFAULT false, _help_requested_from uuid DEFAULT NULL)
RETURNS public.checklist_tasks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_task public.checklist_tasks;
BEGIN
  SELECT * INTO v_task FROM public.checklist_tasks WHERE id = _task_id;
  IF NOT FOUND OR NOT public.is_approved(auth.uid()) OR NOT (v_task.responsible_id = auth.uid() OR v_task.created_by = auth.uid() OR public.has_role(auth.uid(), 'admin')) THEN
    RAISE EXCEPTION 'Sem permissão para atualizar esta tarefa';
  END IF;
  IF _status = 'blocked' AND _block_reason IS NULL THEN RAISE EXCEPTION 'Informe o motivo do bloqueio'; END IF;
  IF _needs_help AND _help_requested_from IS NULL THEN RAISE EXCEPTION 'Selecione quem pode ajudar'; END IF;

  UPDATE public.checklist_tasks SET
    status = _status,
    note = COALESCE(_note, note),
    block_reason = CASE WHEN _status = 'blocked' THEN _block_reason ELSE NULL END,
    block_reason_other = CASE WHEN _status = 'blocked' THEN NULLIF(btrim(_block_reason_other), '') ELSE NULL END,
    needs_help = CASE WHEN _status = 'blocked' THEN _needs_help ELSE false END,
    help_requested_from = CASE WHEN _status = 'blocked' AND _needs_help THEN _help_requested_from ELSE NULL END,
    completed_at = CASE WHEN _status = 'completed' THEN now() ELSE NULL END,
    completed_by = CASE WHEN _status = 'completed' THEN auth.uid() ELSE NULL END
  WHERE id = _task_id RETURNING * INTO v_task;
  RETURN v_task;
END;
$$;
REVOKE ALL ON FUNCTION public.set_checklist_task_status(uuid, public.checklist_status, text, public.checklist_block_reason, text, boolean, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_checklist_task_status(uuid, public.checklist_status, text, public.checklist_block_reason, text, boolean, uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.transfer_checklist_task(_task_id uuid, _new_responsible uuid, _reason text, _note text DEFAULT NULL)
RETURNS public.checklist_tasks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_task public.checklist_tasks;
BEGIN
  IF length(btrim(COALESCE(_reason, ''))) = 0 THEN RAISE EXCEPTION 'Informe o motivo da transferência'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _new_responsible AND approved) THEN RAISE EXCEPTION 'Responsável inválido'; END IF;
  SELECT * INTO v_task FROM public.checklist_tasks WHERE id = _task_id;
  IF NOT FOUND OR NOT public.is_approved(auth.uid()) OR NOT (v_task.responsible_id = auth.uid() OR v_task.created_by = auth.uid() OR public.has_role(auth.uid(), 'admin')) THEN
    RAISE EXCEPTION 'Sem permissão para transferir esta tarefa';
  END IF;
  UPDATE public.checklist_tasks SET responsible_id = _new_responsible, status = 'delegated', delegated_reason = btrim(_reason), note = COALESCE(NULLIF(btrim(_note), ''), note), completed_at = NULL, completed_by = NULL WHERE id = _task_id RETURNING * INTO v_task;
  RETURN v_task;
END;
$$;
REVOKE ALL ON FUNCTION public.transfer_checklist_task(uuid, uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transfer_checklist_task(uuid, uuid, text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.generate_checklist_occurrences(_through date DEFAULT (CURRENT_DATE + 30))
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  tmpl public.checklist_tasks;
  d date;
  slot time;
  created_count integer := 0;
  should_create boolean;
  start_weekday integer;
  weekdays jsonb;
BEGIN
  IF NOT public.is_approved(auth.uid()) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  IF _through > CURRENT_DATE + 90 THEN _through := CURRENT_DATE + 90; END IF;

  FOR tmpl IN SELECT * FROM public.checklist_tasks WHERE is_recurrence_template AND NOT is_archived AND recurrence <> 'none' LOOP
    d := GREATEST(tmpl.scheduled_date, CURRENT_DATE - 1);
    WHILE d <= _through LOOP
      should_create := false;
      IF tmpl.recurrence = 'daily' THEN should_create := true;
      ELSIF tmpl.recurrence = 'weekdays' THEN should_create := EXTRACT(ISODOW FROM d) BETWEEN 1 AND 5;
      ELSIF tmpl.recurrence = 'weekly' THEN should_create := EXTRACT(ISODOW FROM d) = EXTRACT(ISODOW FROM tmpl.scheduled_date);
      ELSIF tmpl.recurrence = 'monthly' THEN should_create := EXTRACT(DAY FROM d) = EXTRACT(DAY FROM tmpl.scheduled_date);
      ELSIF tmpl.recurrence = 'custom' THEN
        weekdays := COALESCE(tmpl.recurrence_config->'weekdays', '[]'::jsonb);
        start_weekday := EXTRACT(ISODOW FROM d)::integer;
        should_create := weekdays @> to_jsonb(ARRAY[start_weekday]);
      END IF;

      IF should_create THEN
        IF cardinality(tmpl.time_slots) > 0 THEN
          FOREACH slot IN ARRAY tmpl.time_slots LOOP
            INSERT INTO public.checklist_tasks(checklist_id,title,description,responsible_id,scheduled_date,scheduled_time,due_at,priority,recurrence,recurrence_config,is_recurrence_template,recurrence_template_id,status,note,position,created_by)
            VALUES (tmpl.checklist_id,tmpl.title,tmpl.description,tmpl.responsible_id,d,slot,(d + slot)::timestamptz,tmpl.priority,'none','{}',false,tmpl.id,'not_started',tmpl.note,tmpl.position,tmpl.created_by)
            ON CONFLICT ON CONSTRAINT checklist_task_occurrence_unique DO NOTHING;
            IF FOUND THEN created_count := created_count + 1; END IF;
          END LOOP;
        ELSE
          INSERT INTO public.checklist_tasks(checklist_id,title,description,responsible_id,scheduled_date,scheduled_time,due_at,priority,recurrence,recurrence_config,is_recurrence_template,recurrence_template_id,status,note,position,created_by)
          VALUES (tmpl.checklist_id,tmpl.title,tmpl.description,tmpl.responsible_id,d,tmpl.scheduled_time,CASE WHEN tmpl.scheduled_time IS NULL THEN NULL ELSE (d + tmpl.scheduled_time)::timestamptz END,tmpl.priority,'none','{}',false,tmpl.id,'not_started',tmpl.note,tmpl.position,tmpl.created_by)
          ON CONFLICT ON CONSTRAINT checklist_task_occurrence_unique DO NOTHING;
          IF FOUND THEN created_count := created_count + 1; END IF;
        END IF;
      END IF;
      d := d + 1;
    END LOOP;
  END LOOP;
  RETURN created_count;
END;
$$;
REVOKE ALL ON FUNCTION public.generate_checklist_occurrences(date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_checklist_occurrences(date) TO authenticated, service_role;

ALTER PUBLICATION supabase_realtime ADD TABLE public.checklist_areas;
ALTER PUBLICATION supabase_realtime ADD TABLE public.checklist_categories;
ALTER PUBLICATION supabase_realtime ADD TABLE public.team_checklists;
ALTER PUBLICATION supabase_realtime ADD TABLE public.checklist_tasks;
ALTER PUBLICATION supabase_realtime ADD TABLE public.checklist_task_supporters;
ALTER PUBLICATION supabase_realtime ADD TABLE public.checklist_task_history;

WITH seed_user AS (
  SELECT id FROM public.profiles WHERE approved ORDER BY created_at LIMIT 1
), areas(name, position, color, icon) AS (
  VALUES ('Comunicação', 10, 'primary', 'messages-square'), ('Social Media', 20, 'pink', 'share-2'), ('Design', 30, 'sky', 'palette'), ('Administração', 40, 'amber', 'briefcase-business')
)
INSERT INTO public.checklist_areas(name, position, color, icon, created_by)
SELECT a.name, a.position, a.color, a.icon, s.id FROM areas a CROSS JOIN seed_user s
ON CONFLICT (name) DO NOTHING;

WITH category_seed(area_name, category_name, position) AS (
  VALUES
  ('Comunicação','Mensagens e Atendimento',10),('Comunicação','Eventos e Parcerias',20),('Comunicação','Convidados e ZCAST',30),('Comunicação','Agenda e Agendamentos',40),('Comunicação','Follow-up',50),('Comunicação','Roteiros',60),('Comunicação','Comunicação Interna',70),('Comunicação','Pendências',80),('Comunicação','Delegações',90),('Comunicação','Pós-evento',100),
  ('Social Media','Planejamento de Conteúdo',10),('Social Media','Produção',20),('Social Media','Reels / Vídeos',30),('Social Media','Stories',40),('Social Media','Feed / Carrosséis',50),('Social Media','Programação',60),('Social Media','Publicação',70),('Social Media','Revisão Pré-publicação',80),('Social Media','Revisão Pós-publicação',90),('Social Media','Engajamento',100),('Social Media','Distribuição Interna',110),('Social Media','Métricas',120),('Social Media','Correções',130),('Social Media','Pendências',140),
  ('Design','Artes para Social',10),('Design','ZCAST',20),('Design','Eventos',30),('Design','Materiais Promocionais',40),('Design','Identidade Visual',50),('Design','Materiais Impressos',60),('Design','Assets de Vídeo',70),('Design','Revisões',80),('Design','Adaptações',90),('Design','Solicitações de Outros Setores',100),('Design','Banco de Assets',110),('Design','Pendências',120),
  ('Administração','Equipe',10),('Administração','Agenda Geral',20),('Administração','Coordenação',30),('Administração','Projetos',40),('Administração','ZCAST',50),('Administração','Eventos',60),('Administração','Prazos',70),('Administração','Financeiro',80),('Administração','Equipamentos',90),('Administração','Documentos',100),('Administração','Reuniões',110),('Administração','Delegações',120),('Administração','Disponibilidade',130),('Administração','Pós-evento',140),('Administração','Pendências Gerais',150)
), seed_user AS (SELECT id FROM public.profiles WHERE approved ORDER BY created_at LIMIT 1)
INSERT INTO public.checklist_categories(area_id, name, position, created_by)
SELECT a.id, c.category_name, c.position, s.id
FROM category_seed c JOIN public.checklist_areas a ON a.name = c.area_name CROSS JOIN seed_user s
ON CONFLICT (area_id, name) DO NOTHING;

WITH seed_user AS (SELECT id FROM public.profiles WHERE approved ORDER BY created_at LIMIT 1)
INSERT INTO public.team_checklists(category_id, name, position, created_by)
SELECT c.id, 'Checklist principal', 10, s.id FROM public.checklist_categories c CROSS JOIN seed_user s
ON CONFLICT (category_id, name) DO NOTHING;