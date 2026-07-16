
-- Allow guild_master to update rpg_missions (previously only creator/admin could).
DROP POLICY IF EXISTS "Creator or admin can update missions" ON public.rpg_missions;
CREATE POLICY "Creator, admin or guild master can update missions"
  ON public.rpg_missions
  FOR UPDATE
  USING (
    created_by = auth.uid()
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'guild_master'::app_role)
  )
  WITH CHECK (
    created_by = auth.uid()
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'guild_master'::app_role)
  );

-- CHECK constraints for status/priority (validation was only on the client).
ALTER TABLE public.rpg_missions
  DROP CONSTRAINT IF EXISTS rpg_missions_status_check,
  DROP CONSTRAINT IF EXISTS rpg_missions_priority_check;

ALTER TABLE public.rpg_missions
  ADD CONSTRAINT rpg_missions_status_check CHECK (status IN ('open','done')),
  ADD CONSTRAINT rpg_missions_priority_check CHECK (priority IN ('low','normal','high'));
