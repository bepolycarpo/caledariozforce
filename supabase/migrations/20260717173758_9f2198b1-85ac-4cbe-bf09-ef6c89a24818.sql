
-- ============================================================
-- Tabela: operational_comments
-- ============================================================
CREATE TABLE public.operational_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE,
  daily_item_id uuid REFERENCES public.daily_items(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  edited_at timestamptz,
  is_deleted boolean NOT NULL DEFAULT false,
  CONSTRAINT operational_comments_parent_xor CHECK (
    (post_id IS NOT NULL AND daily_item_id IS NULL)
    OR (post_id IS NULL AND daily_item_id IS NOT NULL)
  ),
  CONSTRAINT operational_comments_body_len CHECK (char_length(body) <= 4000),
  CONSTRAINT operational_comments_body_not_blank CHECK (btrim(body) <> '')
);

CREATE INDEX operational_comments_post_id_idx ON public.operational_comments(post_id, created_at DESC) WHERE post_id IS NOT NULL;
CREATE INDEX operational_comments_daily_item_id_idx ON public.operational_comments(daily_item_id, created_at DESC) WHERE daily_item_id IS NOT NULL;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.operational_comments TO authenticated;
GRANT ALL ON public.operational_comments TO service_role;

ALTER TABLE public.operational_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "op_comments_select_approved" ON public.operational_comments
  FOR SELECT TO authenticated
  USING (public.is_approved(auth.uid()));

CREATE POLICY "op_comments_insert_own" ON public.operational_comments
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_approved(auth.uid())
    AND auth.uid() = created_by
  );

CREATE POLICY "op_comments_update_author_or_admin" ON public.operational_comments
  FOR UPDATE TO authenticated
  USING (auth.uid() = created_by OR public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (auth.uid() = created_by OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "op_comments_delete_author_or_admin" ON public.operational_comments
  FOR DELETE TO authenticated
  USING (auth.uid() = created_by OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER operational_comments_touch
  BEFORE UPDATE ON public.operational_comments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Impedir alteração de created_by e do parent
CREATE OR REPLACE FUNCTION public.operational_comments_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.created_by IS DISTINCT FROM OLD.created_by
     OR NEW.post_id IS DISTINCT FROM OLD.post_id
     OR NEW.daily_item_id IS DISTINCT FROM OLD.daily_item_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Immutable fields cannot be changed';
  END IF;
  RETURN NEW;
END; $$;

CREATE TRIGGER operational_comments_guard_trg
  BEFORE UPDATE ON public.operational_comments
  FOR EACH ROW EXECUTE FUNCTION public.operational_comments_guard();

-- ============================================================
-- Tabela: operational_activity (histórico automático)
-- ============================================================
CREATE TABLE public.operational_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE,
  daily_item_id uuid REFERENCES public.daily_items(id) ON DELETE CASCADE,
  checklist_item_id uuid,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT operational_activity_parent_xor CHECK (
    (post_id IS NOT NULL AND daily_item_id IS NULL)
    OR (post_id IS NULL AND daily_item_id IS NOT NULL)
  ),
  CONSTRAINT operational_activity_event_type_known CHECK (event_type IN (
    'item_created','title_changed','date_changed','responsible_changed',
    'status_changed','priority_changed','blocked','blocked_reason_changed',
    'next_action_changed','unblock_expected_at_changed','unblocked',
    'completed','reopened',
    'checklist_item_created','checklist_item_completed',
    'checklist_item_reopened','checklist_item_removed','checklist_item_updated'
  )),
  CONSTRAINT operational_activity_metadata_object CHECK (jsonb_typeof(metadata) = 'object')
);

CREATE INDEX operational_activity_post_id_idx ON public.operational_activity(post_id, created_at DESC) WHERE post_id IS NOT NULL;
CREATE INDEX operational_activity_daily_item_id_idx ON public.operational_activity(daily_item_id, created_at DESC) WHERE daily_item_id IS NOT NULL;

GRANT SELECT ON public.operational_activity TO authenticated;
GRANT ALL ON public.operational_activity TO service_role;

ALTER TABLE public.operational_activity ENABLE ROW LEVEL SECURITY;

CREATE POLICY "op_activity_select_approved" ON public.operational_activity
  FOR SELECT TO authenticated
  USING (public.is_approved(auth.uid()));
-- Sem INSERT/UPDATE/DELETE para clientes: apenas gatilhos SECURITY DEFINER inserem.

-- ============================================================
-- Função utilitária: inserir atividade (bypassa RLS via SECURITY DEFINER)
-- ============================================================
CREATE OR REPLACE FUNCTION public.log_operational_activity(
  _post_id uuid,
  _daily_item_id uuid,
  _checklist_item_id uuid,
  _event_type text,
  _metadata jsonb
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.operational_activity(
    post_id, daily_item_id, checklist_item_id, actor_id, event_type, metadata
  ) VALUES (
    _post_id, _daily_item_id, _checklist_item_id, auth.uid(), _event_type,
    COALESCE(_metadata, '{}'::jsonb)
  );
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'log_operational_activity failed: %', SQLERRM;
END; $$;

-- ============================================================
-- Trigger: posts
-- ============================================================
CREATE OR REPLACE FUNCTION public.trg_operational_activity_posts()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.log_operational_activity(NEW.id, NULL, NULL, 'item_created', '{}'::jsonb);
    RETURN NEW;
  END IF;

  IF NEW.title IS DISTINCT FROM OLD.title THEN
    PERFORM public.log_operational_activity(NEW.id, NULL, NULL, 'title_changed', jsonb_build_object('changed', true));
  END IF;
  IF NEW.date IS DISTINCT FROM OLD.date THEN
    PERFORM public.log_operational_activity(NEW.id, NULL, NULL, 'date_changed',
      jsonb_build_object('from', OLD.date, 'to', NEW.date));
  END IF;
  IF NEW.owner IS DISTINCT FROM OLD.owner THEN
    PERFORM public.log_operational_activity(NEW.id, NULL, NULL, 'responsible_changed',
      jsonb_build_object('from', OLD.owner, 'to', NEW.owner));
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    PERFORM public.log_operational_activity(NEW.id, NULL, NULL, 'status_changed',
      jsonb_build_object('from', OLD.status, 'to', NEW.status));
  END IF;
  IF NEW.priority IS DISTINCT FROM OLD.priority THEN
    PERFORM public.log_operational_activity(NEW.id, NULL, NULL, 'priority_changed',
      jsonb_build_object('from', OLD.priority, 'to', NEW.priority));
  END IF;
  IF NEW.is_blocked IS DISTINCT FROM OLD.is_blocked THEN
    PERFORM public.log_operational_activity(NEW.id, NULL, NULL,
      CASE WHEN NEW.is_blocked THEN 'blocked' ELSE 'unblocked' END, '{}'::jsonb);
  END IF;
  IF NEW.blocked_reason IS DISTINCT FROM OLD.blocked_reason AND NEW.is_blocked THEN
    PERFORM public.log_operational_activity(NEW.id, NULL, NULL, 'blocked_reason_changed', jsonb_build_object('changed', true));
  END IF;
  IF NEW.next_action IS DISTINCT FROM OLD.next_action THEN
    PERFORM public.log_operational_activity(NEW.id, NULL, NULL, 'next_action_changed', jsonb_build_object('changed', true));
  END IF;
  IF NEW.unblock_expected_at IS DISTINCT FROM OLD.unblock_expected_at THEN
    PERFORM public.log_operational_activity(NEW.id, NULL, NULL, 'unblock_expected_at_changed',
      jsonb_build_object('from', OLD.unblock_expected_at, 'to', NEW.unblock_expected_at));
  END IF;
  IF NEW.completed IS DISTINCT FROM OLD.completed THEN
    PERFORM public.log_operational_activity(NEW.id, NULL, NULL,
      CASE WHEN NEW.completed THEN 'completed' ELSE 'reopened' END, '{}'::jsonb);
  END IF;
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_operational_activity_posts_ins
  AFTER INSERT ON public.posts FOR EACH ROW
  EXECUTE FUNCTION public.trg_operational_activity_posts();

CREATE TRIGGER trg_operational_activity_posts_upd
  AFTER UPDATE ON public.posts FOR EACH ROW
  EXECUTE FUNCTION public.trg_operational_activity_posts();

-- ============================================================
-- Trigger: daily_items
-- ============================================================
CREATE OR REPLACE FUNCTION public.trg_operational_activity_daily()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.log_operational_activity(NULL, NEW.id, NULL, 'item_created', '{}'::jsonb);
    RETURN NEW;
  END IF;

  IF NEW.title IS DISTINCT FROM OLD.title THEN
    PERFORM public.log_operational_activity(NULL, NEW.id, NULL, 'title_changed', jsonb_build_object('changed', true));
  END IF;
  IF NEW.date IS DISTINCT FROM OLD.date THEN
    PERFORM public.log_operational_activity(NULL, NEW.id, NULL, 'date_changed',
      jsonb_build_object('from', OLD.date, 'to', NEW.date));
  END IF;
  IF NEW.responsible IS DISTINCT FROM OLD.responsible THEN
    PERFORM public.log_operational_activity(NULL, NEW.id, NULL, 'responsible_changed',
      jsonb_build_object('from', OLD.responsible, 'to', NEW.responsible));
  END IF;
  IF NEW.priority IS DISTINCT FROM OLD.priority THEN
    PERFORM public.log_operational_activity(NULL, NEW.id, NULL, 'priority_changed',
      jsonb_build_object('from', OLD.priority, 'to', NEW.priority));
  END IF;
  IF NEW.is_blocked IS DISTINCT FROM OLD.is_blocked THEN
    PERFORM public.log_operational_activity(NULL, NEW.id, NULL,
      CASE WHEN NEW.is_blocked THEN 'blocked' ELSE 'unblocked' END, '{}'::jsonb);
  END IF;
  IF NEW.blocked_reason IS DISTINCT FROM OLD.blocked_reason AND NEW.is_blocked THEN
    PERFORM public.log_operational_activity(NULL, NEW.id, NULL, 'blocked_reason_changed', jsonb_build_object('changed', true));
  END IF;
  IF NEW.next_action IS DISTINCT FROM OLD.next_action THEN
    PERFORM public.log_operational_activity(NULL, NEW.id, NULL, 'next_action_changed', jsonb_build_object('changed', true));
  END IF;
  IF NEW.unblock_expected_at IS DISTINCT FROM OLD.unblock_expected_at THEN
    PERFORM public.log_operational_activity(NULL, NEW.id, NULL, 'unblock_expected_at_changed',
      jsonb_build_object('from', OLD.unblock_expected_at, 'to', NEW.unblock_expected_at));
  END IF;
  IF NEW.completed IS DISTINCT FROM OLD.completed THEN
    PERFORM public.log_operational_activity(NULL, NEW.id, NULL,
      CASE WHEN NEW.completed THEN 'completed' ELSE 'reopened' END, '{}'::jsonb);
  END IF;
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_operational_activity_daily_ins
  AFTER INSERT ON public.daily_items FOR EACH ROW
  EXECUTE FUNCTION public.trg_operational_activity_daily();

CREATE TRIGGER trg_operational_activity_daily_upd
  AFTER UPDATE ON public.daily_items FOR EACH ROW
  EXECUTE FUNCTION public.trg_operational_activity_daily();

-- ============================================================
-- Trigger: operational_checklist_items
-- ============================================================
CREATE OR REPLACE FUNCTION public.trg_operational_activity_checklist()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.log_operational_activity(NEW.post_id, NEW.daily_item_id, NEW.id,
      'checklist_item_created', jsonb_build_object('required', NEW.is_required));
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.is_completed IS DISTINCT FROM OLD.is_completed THEN
      PERFORM public.log_operational_activity(NEW.post_id, NEW.daily_item_id, NEW.id,
        CASE WHEN NEW.is_completed THEN 'checklist_item_completed' ELSE 'checklist_item_reopened' END,
        '{}'::jsonb);
    ELSIF NEW.title IS DISTINCT FROM OLD.title OR NEW.is_required IS DISTINCT FROM OLD.is_required THEN
      -- Não logar reordenação isolada (apenas position mudou)
      PERFORM public.log_operational_activity(NEW.post_id, NEW.daily_item_id, NEW.id,
        'checklist_item_updated', jsonb_build_object('changed', true));
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.log_operational_activity(OLD.post_id, OLD.daily_item_id, OLD.id,
      'checklist_item_removed', '{}'::jsonb);
    RETURN OLD;
  END IF;
  RETURN NULL;
END; $$;

CREATE TRIGGER trg_operational_activity_checklist_ins
  AFTER INSERT ON public.operational_checklist_items FOR EACH ROW
  EXECUTE FUNCTION public.trg_operational_activity_checklist();

CREATE TRIGGER trg_operational_activity_checklist_upd
  AFTER UPDATE ON public.operational_checklist_items FOR EACH ROW
  EXECUTE FUNCTION public.trg_operational_activity_checklist();

CREATE TRIGGER trg_operational_activity_checklist_del
  AFTER DELETE ON public.operational_checklist_items FOR EACH ROW
  EXECUTE FUNCTION public.trg_operational_activity_checklist();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.operational_comments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.operational_activity;
