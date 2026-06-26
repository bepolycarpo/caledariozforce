
CREATE TABLE public.posts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  date DATE NOT NULL,
  type TEXT NOT NULL DEFAULT 'Post feed',
  status TEXT NOT NULL DEFAULT 'Ideia',
  owner TEXT,
  campaign TEXT,
  caption TEXT,
  notes TEXT,
  updated_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.posts TO anon, authenticated;
GRANT ALL ON public.posts TO service_role;

ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read posts" ON public.posts FOR SELECT USING (true);
CREATE POLICY "Public insert posts" ON public.posts FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update posts" ON public.posts FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "Public delete posts" ON public.posts FOR DELETE USING (true);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_posts_updated_at
BEFORE UPDATE ON public.posts
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER PUBLICATION supabase_realtime ADD TABLE public.posts;
ALTER TABLE public.posts REPLICA IDENTITY FULL;

-- Seed data
INSERT INTO public.posts (title, date, type, status, owner, campaign, caption, notes) VALUES
('Bastidores da semana', CURRENT_DATE, 'Stories', 'Ideia', 'Equipe', 'Bastidores', 'Mostrar a rotina por trás das gravações', 'Gravar com celular na vertical'),
('Dica prática de produtividade', CURRENT_DATE + 2, 'Reels', 'Roteiro', 'Equipe', 'Educacional', '3 dicas rápidas para organizar sua semana', 'Usar trilha em alta'),
('FAQ - perguntas frequentes', CURRENT_DATE + 5, 'YouTube', 'Produção', 'Equipe', 'Educacional', 'Respondendo as principais dúvidas da audiência', 'Vídeo longo, ~8 min');
