
-- 1. Add cover_url to posts
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS cover_url text;

-- 2. Create post_history table
CREATE TABLE IF NOT EXISTS public.post_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid,
  action text NOT NULL,
  changed_by text,
  snapshot jsonb,
  diff jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.post_history TO anon, authenticated;
GRANT ALL ON public.post_history TO service_role;

ALTER TABLE public.post_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read post_history" ON public.post_history FOR SELECT USING (true);
CREATE POLICY "Public insert post_history" ON public.post_history FOR INSERT WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_post_history_post_id ON public.post_history(post_id, created_at DESC);

-- 3. Trigger function to record history
CREATE OR REPLACE FUNCTION public.record_post_history()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_diff jsonb := '{}'::jsonb;
  v_user text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_user := NEW.updated_by;
    INSERT INTO public.post_history(post_id, action, changed_by, snapshot, diff)
    VALUES (NEW.id, 'insert', v_user, to_jsonb(NEW), NULL);
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    v_user := NEW.updated_by;
    SELECT jsonb_object_agg(key, jsonb_build_object('old', to_jsonb(OLD)->key, 'new', to_jsonb(NEW)->key))
      INTO v_diff
    FROM (
      SELECT key FROM jsonb_each(to_jsonb(NEW))
      WHERE key NOT IN ('updated_at','created_at')
        AND to_jsonb(NEW)->key IS DISTINCT FROM to_jsonb(OLD)->key
    ) keys;
    IF v_diff IS NOT NULL AND v_diff <> '{}'::jsonb THEN
      INSERT INTO public.post_history(post_id, action, changed_by, snapshot, diff)
      VALUES (NEW.id, 'update', v_user, to_jsonb(NEW), v_diff);
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.post_history(post_id, action, changed_by, snapshot, diff)
    VALUES (OLD.id, 'delete', OLD.updated_by, to_jsonb(OLD), NULL);
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_posts_history ON public.posts;
CREATE TRIGGER trg_posts_history
AFTER INSERT OR UPDATE OR DELETE ON public.posts
FOR EACH ROW EXECUTE FUNCTION public.record_post_history();

-- 4. Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.post_history;
