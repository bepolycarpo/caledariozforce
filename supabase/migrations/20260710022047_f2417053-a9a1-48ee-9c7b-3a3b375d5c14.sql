
-- Tabela de missões da guilda ZFORCE
CREATE TABLE public.rpg_missions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  topics jsonb NOT NULL DEFAULT '[]'::jsonb, -- [{id, text, done, done_by, done_at}]
  status text NOT NULL DEFAULT 'open',       -- 'open' | 'done'
  priority text NOT NULL DEFAULT 'normal',   -- 'low' | 'normal' | 'high'
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  completed_at timestamptz,
  completed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.rpg_missions TO authenticated;
GRANT ALL ON public.rpg_missions TO service_role;

ALTER TABLE public.rpg_missions ENABLE ROW LEVEL SECURITY;

-- Qualquer usuário aprovado vê todas as missões
CREATE POLICY "Approved users can view missions"
  ON public.rpg_missions FOR SELECT
  TO authenticated
  USING (public.is_approved(auth.uid()));

-- Qualquer usuário aprovado pode criar
CREATE POLICY "Approved users can create missions"
  ON public.rpg_missions FOR INSERT
  TO authenticated
  WITH CHECK (public.is_approved(auth.uid()) AND created_by = auth.uid());

-- Qualquer usuário aprovado pode editar (marcar tópicos, editar descrição)
CREATE POLICY "Approved users can update missions"
  ON public.rpg_missions FOR UPDATE
  TO authenticated
  USING (public.is_approved(auth.uid()))
  WITH CHECK (public.is_approved(auth.uid()));

-- Só criador ou admin pode remover
CREATE POLICY "Creator or admin can delete missions"
  ON public.rpg_missions FOR DELETE
  TO authenticated
  USING (created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role));

-- Trigger de updated_at
CREATE TRIGGER trg_rpg_missions_updated_at
  BEFORE UPDATE ON public.rpg_missions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.rpg_missions;
