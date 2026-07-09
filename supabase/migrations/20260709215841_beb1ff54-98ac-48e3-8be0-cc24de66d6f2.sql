
-- ============= z_news_items =============
CREATE TABLE public.z_news_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  summary text,
  category text,
  source_name text,
  source_url text,
  original_url text,
  image_url text,
  published_at timestamptz,
  relevance text NOT NULL DEFAULT 'media' CHECK (relevance IN ('baixa','media','alta','urgente')),
  suggested_format text CHECK (suggested_format IN ('Reels','Stories','Carrossel','TikTok','Shorts','ZCAST','Artigo','Cobertura')),
  editorial_status text NOT NULL DEFAULT 'nova' CHECK (editorial_status IN ('nova','salva','em_analise','transformada','descartada')),
  zforce_angle text,
  hook_suggestion text,
  caption_suggestion text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.z_news_items TO authenticated;
GRANT ALL ON public.z_news_items TO service_role;

ALTER TABLE public.z_news_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved users can view z_news_items"
  ON public.z_news_items FOR SELECT
  TO authenticated
  USING (public.is_approved(auth.uid()));

CREATE POLICY "Approved users can insert z_news_items"
  ON public.z_news_items FOR INSERT
  TO authenticated
  WITH CHECK (public.is_approved(auth.uid()));

CREATE POLICY "Approved users can update z_news_items"
  ON public.z_news_items FOR UPDATE
  TO authenticated
  USING (public.is_approved(auth.uid()))
  WITH CHECK (public.is_approved(auth.uid()));

CREATE POLICY "Approved users can delete z_news_items"
  ON public.z_news_items FOR DELETE
  TO authenticated
  USING (public.is_approved(auth.uid()));

CREATE TRIGGER update_z_news_items_updated_at
  BEFORE UPDATE ON public.z_news_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX z_news_items_status_idx ON public.z_news_items (editorial_status);
CREATE INDEX z_news_items_published_at_idx ON public.z_news_items (published_at DESC);

-- ============= z_news_settings =============
CREATE TABLE public.z_news_settings (
  id text PRIMARY KEY DEFAULT 'global',
  categories text[] NOT NULL DEFAULT ARRAY['anime','manga','games','cinema','series','cultura_pop','tecnologia','cosplay','eventos']::text[],
  keywords text[] NOT NULL DEFAULT ARRAY[]::text[],
  sources text[] NOT NULL DEFAULT ARRAY[]::text[],
  daily_update_time time NOT NULL DEFAULT '08:00',
  max_items_per_day int NOT NULL DEFAULT 20,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT z_news_settings_singleton CHECK (id = 'global')
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.z_news_settings TO authenticated;
GRANT ALL ON public.z_news_settings TO service_role;

ALTER TABLE public.z_news_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved users can view z_news_settings"
  ON public.z_news_settings FOR SELECT
  TO authenticated
  USING (public.is_approved(auth.uid()));

CREATE POLICY "Admins can insert z_news_settings"
  ON public.z_news_settings FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update z_news_settings"
  ON public.z_news_settings FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_z_news_settings_updated_at
  BEFORE UPDATE ON public.z_news_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.z_news_settings (id) VALUES ('global') ON CONFLICT (id) DO NOTHING;
