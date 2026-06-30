
-- 1) equipment registry
CREATE TABLE public.equipment (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  number TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'disponivel',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX equipment_number_unique ON public.equipment (lower(number));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.equipment TO authenticated;
GRANT ALL ON public.equipment TO service_role;
ALTER TABLE public.equipment ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Approved users manage equipment" ON public.equipment
  FOR ALL TO authenticated
  USING (public.is_approved(auth.uid()))
  WITH CHECK (public.is_approved(auth.uid()));
CREATE TRIGGER update_equipment_updated_at BEFORE UPDATE ON public.equipment
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2) event teams
CREATE TABLE public.event_teams (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
  event_name TEXT,
  team_name TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_teams TO authenticated;
GRANT ALL ON public.event_teams TO service_role;
ALTER TABLE public.event_teams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Approved users manage event_teams" ON public.event_teams
  FOR ALL TO authenticated
  USING (public.is_approved(auth.uid()))
  WITH CHECK (public.is_approved(auth.uid()));
CREATE TRIGGER update_event_teams_updated_at BEFORE UPDATE ON public.event_teams
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 3) equipment assigned to event teams
CREATE TABLE public.event_team_equipment (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id UUID NOT NULL REFERENCES public.event_teams(id) ON DELETE CASCADE,
  equipment_id UUID NOT NULL REFERENCES public.equipment(id) ON DELETE CASCADE,
  returned BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (team_id, equipment_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_team_equipment TO authenticated;
GRANT ALL ON public.event_team_equipment TO service_role;
ALTER TABLE public.event_team_equipment ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Approved users manage event_team_equipment" ON public.event_team_equipment
  FOR ALL TO authenticated
  USING (public.is_approved(auth.uid()))
  WITH CHECK (public.is_approved(auth.uid()));
CREATE TRIGGER update_event_team_equipment_updated_at BEFORE UPDATE ON public.event_team_equipment
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.equipment;
ALTER PUBLICATION supabase_realtime ADD TABLE public.event_teams;
ALTER PUBLICATION supabase_realtime ADD TABLE public.event_team_equipment;
ALTER TABLE public.equipment REPLICA IDENTITY FULL;
ALTER TABLE public.event_teams REPLICA IDENTITY FULL;
ALTER TABLE public.event_team_equipment REPLICA IDENTITY FULL;
