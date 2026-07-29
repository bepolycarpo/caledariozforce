
CREATE TABLE public.scripts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  drive_url text,
  doc_id text,
  content text NOT NULL DEFAULT '',
  content_html text,
  import_status text NOT NULL DEFAULT 'empty',
  import_error text,
  imported_at timestamptz,
  tags text[] NOT NULL DEFAULT '{}'::text[],
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.scripts TO authenticated;
GRANT ALL ON public.scripts TO service_role;

ALTER TABLE public.scripts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "scripts_select_approved" ON public.scripts
  FOR SELECT TO authenticated
  USING (public.is_approved(auth.uid()));

CREATE POLICY "scripts_insert_approved" ON public.scripts
  FOR INSERT TO authenticated
  WITH CHECK (public.is_approved(auth.uid()) AND created_by = auth.uid());

CREATE POLICY "scripts_update_owner_or_admin" ON public.scripts
  FOR UPDATE TO authenticated
  USING (created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "scripts_delete_owner_or_admin" ON public.scripts
  FOR DELETE TO authenticated
  USING (created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER scripts_updated_at
  BEFORE UPDATE ON public.scripts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX scripts_created_at_idx ON public.scripts(created_at DESC);
CREATE INDEX scripts_created_by_idx ON public.scripts(created_by);

-- posts.script_id agora aponta semanticamente para public.scripts.
-- Limpa vínculos antigos (que apontavam para daily_items) para evitar referências
-- órfãs após a troca. Não removemos os daily_items existentes.
UPDATE public.posts SET script_id = NULL WHERE script_id IS NOT NULL;
