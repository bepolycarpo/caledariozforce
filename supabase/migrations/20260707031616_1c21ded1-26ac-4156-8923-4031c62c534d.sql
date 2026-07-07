-- 1. CREATE TABLE
CREATE TABLE public.daily_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('production', 'script', 'recording_day')),
  title TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  responsible TEXT,
  notes TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  progress SMALLINT NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_daily_items_kind_date ON public.daily_items(kind, date DESC);
CREATE INDEX idx_daily_items_date ON public.daily_items(date DESC);

-- 2. GRANTS
GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_items TO authenticated;
GRANT ALL ON public.daily_items TO service_role;

-- 3. RLS
ALTER TABLE public.daily_items ENABLE ROW LEVEL SECURITY;

-- 4. POLICIES (mesmo padrão de posts/events: authenticated users tem acesso total)
CREATE POLICY "Authenticated users can view daily items"
  ON public.daily_items FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert daily items"
  ON public.daily_items FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update daily items"
  ON public.daily_items FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete daily items"
  ON public.daily_items FOR DELETE
  TO authenticated
  USING (true);

-- Trigger de updated_at
CREATE TRIGGER update_daily_items_updated_at
  BEFORE UPDATE ON public.daily_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.daily_items;
ALTER TABLE public.daily_items REPLICA IDENTITY FULL;