-- 1) contacts: restrict UPDATE to creator or admin (matches DELETE policy)
DROP POLICY IF EXISTS "Approved users can update contacts" ON public.contacts;
CREATE POLICY "Creators or admins can update contacts"
  ON public.contacts FOR UPDATE TO authenticated
  USING (created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role));

-- 2) event_teams: split the single ALL policy into per-command scoped policies
DROP POLICY IF EXISTS "Approved users manage event_teams" ON public.event_teams;

CREATE POLICY "Approved users view event_teams"
  ON public.event_teams FOR SELECT TO authenticated
  USING (public.is_approved(auth.uid()));

CREATE POLICY "Approved users create event_teams"
  ON public.event_teams FOR INSERT TO authenticated
  WITH CHECK (public.is_approved(auth.uid()));

CREATE POLICY "Admins update event_teams"
  ON public.event_teams FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins delete event_teams"
  ON public.event_teams FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));