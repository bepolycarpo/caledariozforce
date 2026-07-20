
-- 1) Novas colunas de pipeline
ALTER TABLE public.content_ideas
  ADD COLUMN IF NOT EXISTS board_stage text NOT NULL DEFAULT 'brainstorm',
  ADD COLUMN IF NOT EXISTS board_position numeric NOT NULL DEFAULT 1000;

-- Restringe valores válidos (drop antes para permitir re-run)
ALTER TABLE public.content_ideas DROP CONSTRAINT IF EXISTS content_ideas_board_stage_chk;
ALTER TABLE public.content_ideas
  ADD CONSTRAINT content_ideas_board_stage_chk
  CHECK (board_stage IN ('brainstorm','unload','structure','refine','record','edit','ready_to_post'));

CREATE INDEX IF NOT EXISTS idx_content_ideas_board_stage_position
  ON public.content_ideas (board_stage, board_position);

-- 2) Backfill: espalha ideias existentes conforme status atual
UPDATE public.content_ideas
   SET board_stage = CASE
     WHEN status = 'inbox' THEN 'brainstorm'
     WHEN status = 'developing' THEN 'structure'
     WHEN status = 'ready' THEN 'ready_to_post'
     WHEN status = 'planned' THEN 'ready_to_post'
     WHEN status = 'produced' THEN 'ready_to_post'
     ELSE 'brainstorm'
   END
 WHERE board_stage = 'brainstorm' AND status <> 'inbox';

-- 3) RPC segura para mover / reordenar
CREATE OR REPLACE FUNCTION public.move_idea_on_board(
  _idea_id uuid,
  _stage text,
  _position numeric
) RETURNS public.content_ideas
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_idea public.content_ideas;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE='42501';
  END IF;
  IF _stage NOT IN ('brainstorm','unload','structure','refine','record','edit','ready_to_post') THEN
    RAISE EXCEPTION 'Invalid stage: %', _stage USING ERRCODE='22023';
  END IF;

  SELECT * INTO v_idea FROM public.content_ideas WHERE id = _idea_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Idea not found' USING ERRCODE='02000';
  END IF;

  IF NOT (
    v_idea.created_by = v_uid
    OR v_idea.assigned_to = v_uid
    OR public.has_role(v_uid, 'admin'::app_role)
  ) THEN
    RAISE EXCEPTION 'No permission to move this idea' USING ERRCODE='42501';
  END IF;

  UPDATE public.content_ideas
     SET board_stage = _stage,
         board_position = COALESCE(_position, 1000),
         updated_at = now()
   WHERE id = _idea_id
  RETURNING * INTO v_idea;

  RETURN v_idea;
END;
$$;

REVOKE ALL ON FUNCTION public.move_idea_on_board(uuid, text, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.move_idea_on_board(uuid, text, numeric) TO authenticated;
