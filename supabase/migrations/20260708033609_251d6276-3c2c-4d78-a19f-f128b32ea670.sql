
CREATE TABLE public.important_links (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category TEXT NOT NULL,
  label TEXT NOT NULL,
  url TEXT,
  username TEXT,
  password TEXT,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.important_links TO authenticated;
GRANT ALL ON public.important_links TO service_role;

ALTER TABLE public.important_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved users can view important links"
  ON public.important_links FOR SELECT TO authenticated
  USING (public.is_approved(auth.uid()));

CREATE POLICY "Approved users can insert important links"
  ON public.important_links FOR INSERT TO authenticated
  WITH CHECK (public.is_approved(auth.uid()));

CREATE POLICY "Approved users can update important links"
  ON public.important_links FOR UPDATE TO authenticated
  USING (public.is_approved(auth.uid())) WITH CHECK (public.is_approved(auth.uid()));

CREATE POLICY "Approved users can delete important links"
  ON public.important_links FOR DELETE TO authenticated
  USING (public.is_approved(auth.uid()));

CREATE TRIGGER update_important_links_updated_at
  BEFORE UPDATE ON public.important_links
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_important_links_category ON public.important_links(category);
