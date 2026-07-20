
-- =========================================================
-- CENTRAL DE IDEIAS EDITORIAIS — Onda inicial
-- =========================================================

-- ---------- 1. content_lines ----------
CREATE TABLE IF NOT EXISTS public.content_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  color text,
  icon text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.content_lines TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.content_lines TO authenticated;
GRANT ALL ON public.content_lines TO service_role;

ALTER TABLE public.content_lines ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved members read active lines"
  ON public.content_lines FOR SELECT TO authenticated
  USING (public.is_approved(auth.uid()) AND (is_active OR public.has_role(auth.uid(), 'admin'::app_role)));

CREATE POLICY "Admins manage content lines insert"
  ON public.content_lines FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins manage content lines update"
  ON public.content_lines FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins manage content lines delete"
  ON public.content_lines FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER content_lines_updated_at
  BEFORE UPDATE ON public.content_lines
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ---------- 2. idea_subcategories ----------
CREATE TABLE IF NOT EXISTS public.idea_subcategories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_line_id uuid NOT NULL REFERENCES public.content_lines(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (content_line_id, slug)
);

CREATE INDEX IF NOT EXISTS idea_subcategories_line_idx
  ON public.idea_subcategories(content_line_id) WHERE is_active;

GRANT SELECT ON public.idea_subcategories TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.idea_subcategories TO authenticated;
GRANT ALL ON public.idea_subcategories TO service_role;

ALTER TABLE public.idea_subcategories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved members read active subcategories"
  ON public.idea_subcategories FOR SELECT TO authenticated
  USING (public.is_approved(auth.uid()) AND (is_active OR public.has_role(auth.uid(), 'admin'::app_role)));

CREATE POLICY "Admins manage subcategories insert"
  ON public.idea_subcategories FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins manage subcategories update"
  ON public.idea_subcategories FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins manage subcategories delete"
  ON public.idea_subcategories FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER idea_subcategories_updated_at
  BEFORE UPDATE ON public.idea_subcategories
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ---------- 3. content_ideas ----------
CREATE TABLE IF NOT EXISTS public.content_ideas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text,
  content_line_id uuid REFERENCES public.content_lines(id) ON DELETE SET NULL,
  subcategory_id uuid REFERENCES public.idea_subcategories(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'inbox',
  priority text NOT NULL DEFAULT 'normal',
  visibility text NOT NULL DEFAULT 'team',
  tags text[] NOT NULL DEFAULT '{}',
  created_by uuid NOT NULL,
  assigned_to uuid,
  is_pinned boolean NOT NULL DEFAULT false,
  suggested_format text,
  suggested_platforms text[],
  hook text,
  approach text,
  audience text,
  source_url text,
  reference_notes text,
  suggested_date date,
  converted_post_id uuid REFERENCES public.posts(id) ON DELETE SET NULL,
  converted_at timestamptz,
  archived_at timestamptz,
  discarded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT content_ideas_status_check CHECK (status IN ('inbox','developing','ready','planned','produced','archived','discarded')),
  CONSTRAINT content_ideas_priority_check CHECK (priority IN ('low','normal','high','urgent')),
  CONSTRAINT content_ideas_visibility_check CHECK (visibility IN ('team','private'))
);

CREATE INDEX IF NOT EXISTS content_ideas_created_by_idx ON public.content_ideas(created_by);
CREATE INDEX IF NOT EXISTS content_ideas_assigned_to_idx ON public.content_ideas(assigned_to);
CREATE INDEX IF NOT EXISTS content_ideas_line_idx ON public.content_ideas(content_line_id);
CREATE INDEX IF NOT EXISTS content_ideas_subcategory_idx ON public.content_ideas(subcategory_id);
CREATE INDEX IF NOT EXISTS content_ideas_status_idx ON public.content_ideas(status);
CREATE INDEX IF NOT EXISTS content_ideas_visibility_idx ON public.content_ideas(visibility);
CREATE INDEX IF NOT EXISTS content_ideas_created_at_idx ON public.content_ideas(created_at DESC);
CREATE INDEX IF NOT EXISTS content_ideas_converted_post_idx ON public.content_ideas(converted_post_id);
CREATE INDEX IF NOT EXISTS content_ideas_pinned_idx ON public.content_ideas(is_pinned) WHERE is_pinned;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.content_ideas TO authenticated;
GRANT ALL ON public.content_ideas TO service_role;

ALTER TABLE public.content_ideas ENABLE ROW LEVEL SECURITY;

-- SELECT: team ideas visible to any approved member; private only to author
CREATE POLICY "Read content ideas by visibility"
  ON public.content_ideas FOR SELECT TO authenticated
  USING (
    public.is_approved(auth.uid())
    AND (
      visibility = 'team'
      OR (visibility = 'private' AND created_by = auth.uid())
      OR public.has_role(auth.uid(), 'admin'::app_role)
    )
  );

-- INSERT: any approved authenticated user, must be author
CREATE POLICY "Approved members create own ideas"
  ON public.content_ideas FOR INSERT TO authenticated
  WITH CHECK (
    public.is_approved(auth.uid())
    AND created_by = auth.uid()
  );

-- UPDATE: author, assignee or admin
CREATE POLICY "Authorized users update ideas"
  ON public.content_ideas FOR UPDATE TO authenticated
  USING (
    public.is_approved(auth.uid())
    AND (
      created_by = auth.uid()
      OR assigned_to = auth.uid()
      OR public.has_role(auth.uid(), 'admin'::app_role)
    )
  )
  WITH CHECK (
    public.is_approved(auth.uid())
    AND (
      created_by = auth.uid()
      OR assigned_to = auth.uid()
      OR public.has_role(auth.uid(), 'admin'::app_role)
    )
  );

-- DELETE: author or admin
CREATE POLICY "Author or admin delete ideas"
  ON public.content_ideas FOR DELETE TO authenticated
  USING (
    created_by = auth.uid()
    OR public.has_role(auth.uid(), 'admin'::app_role)
  );

CREATE TRIGGER content_ideas_updated_at
  BEFORE UPDATE ON public.content_ideas
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Guard trigger: protect immutable/privileged fields from client writes
CREATE OR REPLACE FUNCTION public.content_ideas_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_convert_ctx boolean := current_setting('app.idea_convert_ctx', true) = 'convert_idea';
  v_is_sync_ctx boolean := current_setting('app.idea_sync_ctx', true) = 'sync_from_post';
BEGIN
  -- created_by is immutable
  IF NEW.created_by IS DISTINCT FROM OLD.created_by THEN
    RAISE EXCEPTION 'Cannot change idea owner' USING ERRCODE='42501';
  END IF;

  -- converted_post_id / converted_at only writable by the conversion RPC or sync trigger
  IF (NEW.converted_post_id IS DISTINCT FROM OLD.converted_post_id
      OR NEW.converted_at IS DISTINCT FROM OLD.converted_at)
     AND NOT v_is_convert_ctx AND NOT v_is_sync_ctx THEN
    RAISE EXCEPTION 'converted_post_id can only be set via convert_idea_to_post' USING ERRCODE='42501';
  END IF;

  -- planned / produced require a linked post
  IF NEW.status IN ('planned','produced') AND NEW.converted_post_id IS NULL THEN
    RAISE EXCEPTION 'Status % requires a linked post', NEW.status USING ERRCODE='22023';
  END IF;

  -- archive / discard timestamps
  IF NEW.status = 'archived' AND NEW.archived_at IS NULL THEN
    NEW.archived_at := now();
  ELSIF NEW.status <> 'archived' THEN
    NEW.archived_at := NULL;
  END IF;
  IF NEW.status = 'discarded' AND NEW.discarded_at IS NULL THEN
    NEW.discarded_at := now();
  ELSIF NEW.status <> 'discarded' THEN
    NEW.discarded_at := NULL;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER content_ideas_guard
  BEFORE UPDATE ON public.content_ideas
  FOR EACH ROW EXECUTE FUNCTION public.content_ideas_guard();

CREATE OR REPLACE FUNCTION public.content_ideas_insert_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- fresh ideas can't be marked planned/produced without a post
  IF NEW.status IN ('planned','produced') AND NEW.converted_post_id IS NULL THEN
    RAISE EXCEPTION 'Status % requires a linked post', NEW.status USING ERRCODE='22023';
  END IF;
  IF NEW.status = 'archived' AND NEW.archived_at IS NULL THEN NEW.archived_at := now(); END IF;
  IF NEW.status = 'discarded' AND NEW.discarded_at IS NULL THEN NEW.discarded_at := now(); END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER content_ideas_insert_guard
  BEFORE INSERT ON public.content_ideas
  FOR EACH ROW EXECUTE FUNCTION public.content_ideas_insert_guard();

-- ---------- 4. Conversion RPC ----------
CREATE OR REPLACE FUNCTION public.convert_idea_to_post(
  _idea_id uuid,
  _post_payload jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_idea public.content_ideas;
  v_post_id uuid;
  v_title text;
  v_date date;
  v_time text;
  v_type text;
  v_status text;
  v_owner text;
  v_caption text;
  v_notes text;
  v_platforms text[];
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE='42501'; END IF;
  IF NOT public.is_approved(v_uid) THEN RAISE EXCEPTION 'User not approved' USING ERRCODE='42501'; END IF;

  SELECT * INTO v_idea FROM public.content_ideas WHERE id = _idea_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Idea not found' USING ERRCODE='02000'; END IF;

  -- Permission check mirrors RLS
  IF NOT (
    v_idea.created_by = v_uid
    OR v_idea.assigned_to = v_uid
    OR public.has_role(v_uid, 'admin'::app_role)
  ) THEN
    RAISE EXCEPTION 'No permission to convert this idea' USING ERRCODE='42501';
  END IF;

  IF v_idea.converted_post_id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'converted', false,
      'already_converted', true,
      'post_id', v_idea.converted_post_id
    );
  END IF;

  v_title    := COALESCE(NULLIF(trim(_post_payload->>'title'), ''), v_idea.title);
  v_date     := COALESCE((_post_payload->>'date')::date, v_idea.suggested_date, (now() AT TIME ZONE 'America/Sao_Paulo')::date);
  v_time     := NULLIF(_post_payload->>'time', '');
  v_type     := COALESCE(NULLIF(_post_payload->>'type', ''), 'Post');
  v_status   := COALESCE(NULLIF(_post_payload->>'status', ''), 'Ideia');
  v_owner    := NULLIF(_post_payload->>'owner', '');
  v_caption  := NULLIF(_post_payload->>'caption', '');
  v_notes    := COALESCE(NULLIF(_post_payload->>'notes', ''), v_idea.body);
  IF _post_payload ? 'platforms' THEN
    SELECT array_agg(value::text) INTO v_platforms
    FROM jsonb_array_elements_text(_post_payload->'platforms');
  ELSIF v_idea.suggested_platforms IS NOT NULL THEN
    v_platforms := v_idea.suggested_platforms;
  END IF;

  INSERT INTO public.posts (
    title, date, time, type, status, owner, caption, notes,
    platforms, created_by, updated_by
  ) VALUES (
    v_title, v_date, v_time, v_type, v_status, v_owner, v_caption, v_notes,
    v_platforms, v_uid,
    COALESCE((SELECT display_name FROM public.profiles WHERE id = v_uid), '')
  ) RETURNING id INTO v_post_id;

  PERFORM set_config('app.idea_convert_ctx', 'convert_idea', true);
  UPDATE public.content_ideas
    SET converted_post_id = v_post_id,
        converted_at = now(),
        status = 'planned'
    WHERE id = _idea_id;
  PERFORM set_config('app.idea_convert_ctx', '', true);

  RETURN jsonb_build_object(
    'converted', true,
    'post_id', v_post_id,
    'idea_id', _idea_id
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.convert_idea_to_post(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.convert_idea_to_post(uuid, jsonb) TO authenticated;

-- ---------- 5. Post → Idea sync trigger ----------
CREATE OR REPLACE FUNCTION public.sync_idea_from_post()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    -- When the linked post is finalized, mark idea as produced
    IF NEW.status = 'finalizado' AND (OLD.status IS DISTINCT FROM NEW.status) THEN
      PERFORM set_config('app.idea_sync_ctx', 'sync_from_post', true);
      UPDATE public.content_ideas
        SET status = 'produced'
        WHERE converted_post_id = NEW.id
          AND status IN ('planned','ready','developing','inbox');
      PERFORM set_config('app.idea_sync_ctx', '', true);
    END IF;
    -- When it's un-finalized, drop back to planned
    IF OLD.status = 'finalizado' AND NEW.status <> 'finalizado' THEN
      PERFORM set_config('app.idea_sync_ctx', 'sync_from_post', true);
      UPDATE public.content_ideas
        SET status = 'planned'
        WHERE converted_post_id = NEW.id AND status = 'produced';
      PERFORM set_config('app.idea_sync_ctx', '', true);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_idea_from_post ON public.posts;
CREATE TRIGGER trg_sync_idea_from_post
  AFTER UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.sync_idea_from_post();

-- Handle DELETE: return idea to 'ready' and clear link
CREATE OR REPLACE FUNCTION public.sync_idea_on_post_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM set_config('app.idea_sync_ctx', 'sync_from_post', true);
  UPDATE public.content_ideas
    SET status = 'ready',
        converted_post_id = NULL,
        converted_at = NULL
    WHERE converted_post_id = OLD.id;
  PERFORM set_config('app.idea_sync_ctx', '', true);
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_idea_on_post_delete ON public.posts;
CREATE TRIGGER trg_sync_idea_on_post_delete
  BEFORE DELETE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.sync_idea_on_post_delete();

-- ---------- 6. Seeds (idempotent) ----------
INSERT INTO public.content_lines (name, slug, description, color, sort_order) VALUES
  ('Bom Dia', 'bom-dia', 'Postagens diárias de bom dia com referências pop e nerd', '#F59E0B', 10),
  ('ZNEWS Informa', 'znews-informa', 'Notícias e informativos da ZFORCE', '#3B82F6', 20),
  ('CDD', 'cdd', 'Conteúdos de CDD — rankings, tier lists e opiniões', '#8B5CF6', 30),
  ('ZFace', 'zface', 'Conteúdos de ZFace', '#EC4899', 40),
  ('EXP N', 'exp-n', 'Conteúdos EXP N', '#10B981', 50),
  ('Podcast', 'podcast', 'Roteiros e ideias para o podcast', '#EF4444', 60),
  ('Institucional', 'institucional', 'Conteúdos institucionais da ZFORCE', '#6B7280', 70),
  ('Outros', 'outros', 'Ideias ainda não categorizadas', '#9CA3AF', 99)
ON CONFLICT (slug) DO NOTHING;

-- ---------- 7. Realtime ----------
ALTER PUBLICATION supabase_realtime ADD TABLE public.content_ideas;
ALTER PUBLICATION supabase_realtime ADD TABLE public.content_lines;
ALTER PUBLICATION supabase_realtime ADD TABLE public.idea_subcategories;
