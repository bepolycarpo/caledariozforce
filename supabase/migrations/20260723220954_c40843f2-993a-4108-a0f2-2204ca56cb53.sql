DROP POLICY IF EXISTS "Admins update event_teams" ON public.event_teams;
DROP POLICY IF EXISTS "Admins delete event_teams" ON public.event_teams;

CREATE POLICY "Approved users update event_teams"
  ON public.event_teams
  FOR UPDATE
  TO authenticated
  USING (public.is_approved(auth.uid()))
  WITH CHECK (public.is_approved(auth.uid()));

CREATE POLICY "Approved users delete event_teams"
  ON public.event_teams
  FOR DELETE
  TO authenticated
  USING (public.is_approved(auth.uid()));