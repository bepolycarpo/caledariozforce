ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS script_id uuid REFERENCES public.daily_items(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_posts_script_id ON public.posts(script_id);