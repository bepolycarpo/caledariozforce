
CREATE TABLE public.podcasts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  guest text,
  description text,
  cover_url text,
  drive_links jsonb DEFAULT '[]'::jsonb,
  owner text,
  record_date date,
  record_time time,
  edit_date date,
  edit_time time,
  publish_date date,
  publish_time time,
  platforms text[] DEFAULT '{}'::text[],
  status text NOT NULL DEFAULT 'Ideia',
  created_by uuid,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.podcasts TO authenticated;
GRANT ALL ON public.podcasts TO service_role;

ALTER TABLE public.podcasts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved read podcasts" ON public.podcasts FOR SELECT USING (public.is_approved(auth.uid()));
CREATE POLICY "Approved insert podcasts" ON public.podcasts FOR INSERT WITH CHECK (public.is_approved(auth.uid()));
CREATE POLICY "Approved update podcasts" ON public.podcasts FOR UPDATE USING (public.is_approved(auth.uid())) WITH CHECK (public.is_approved(auth.uid()));
CREATE POLICY "Approved delete podcasts" ON public.podcasts FOR DELETE USING (public.is_approved(auth.uid()));

CREATE TRIGGER podcasts_updated_at
  BEFORE UPDATE ON public.podcasts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.posts
  ADD COLUMN podcast_id uuid REFERENCES public.podcasts(id) ON DELETE CASCADE,
  ADD COLUMN podcast_stage text CHECK (podcast_stage IN ('gravacao','edicao','publicacao'));

CREATE INDEX idx_posts_podcast_id ON public.posts(podcast_id);
