
DROP POLICY IF EXISTS "ops history insert" ON public.operations_mission_history;
CREATE POLICY "ops history insert" ON public.operations_mission_history
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (
    SELECT 1 FROM public.operations_missions m
    WHERE m.id = operations_mission_history.mission_id
      AND (auth.uid() = m.owner_id
           OR auth.uid() = m.created_by
           OR auth.uid() = ANY(m.collaborator_ids)
           OR public.has_role(auth.uid(), 'admin'::app_role))
  )
);

DROP POLICY IF EXISTS "Approved insert history" ON public.post_history;
CREATE POLICY "Approved insert history" ON public.post_history
FOR INSERT TO authenticated
WITH CHECK (
  public.is_approved(auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.posts p
    WHERE p.id = post_history.post_id
  )
);
