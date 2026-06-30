
ALTER TABLE public.event_teams
  ADD COLUMN IF NOT EXISTS members TEXT[] NOT NULL DEFAULT '{}'::text[];
