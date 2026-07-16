
-- 1) operations_missions update: add WITH CHECK preventing ownership reassignment by non-owner/creator/admin
DROP POLICY IF EXISTS "ops missions update" ON public.operations_missions;
CREATE POLICY "ops missions update"
ON public.operations_missions
FOR UPDATE
USING (
  (auth.uid() = owner_id)
  OR (auth.uid() = created_by)
  OR (auth.uid() = ANY (collaborator_ids))
  OR has_role(auth.uid(), 'admin'::app_role)
)
WITH CHECK (
  (
    (auth.uid() = owner_id)
    OR (auth.uid() = created_by)
    OR (auth.uid() = ANY (collaborator_ids))
    OR has_role(auth.uid(), 'admin'::app_role)
  )
  AND (
    -- Only owner/creator/admin may change ownership or collaborator list
    (
      owner_id = (SELECT m.owner_id FROM public.operations_missions m WHERE m.id = operations_missions.id)
      AND created_by = (SELECT m.created_by FROM public.operations_missions m WHERE m.id = operations_missions.id)
      AND collaborator_ids IS NOT DISTINCT FROM (SELECT m.collaborator_ids FROM public.operations_missions m WHERE m.id = operations_missions.id)
    )
    OR (auth.uid() = (SELECT m.owner_id FROM public.operations_missions m WHERE m.id = operations_missions.id))
    OR (auth.uid() = (SELECT m.created_by FROM public.operations_missions m WHERE m.id = operations_missions.id))
    OR has_role(auth.uid(), 'admin'::app_role)
  )
);

-- 2) profiles update: restrict WITH CHECK to intended editable columns
--    Non-admins may not change id, email, or approved on their own row.
DROP POLICY IF EXISTS "Users update own display_name" ON public.profiles;
CREATE POLICY "Users update own profile fields"
ON public.profiles
FOR UPDATE
USING (id = auth.uid())
WITH CHECK (
  id = auth.uid()
  AND email IS NOT DISTINCT FROM (SELECT p.email FROM public.profiles p WHERE p.id = auth.uid())
  AND approved IS NOT DISTINCT FROM (SELECT p.approved FROM public.profiles p WHERE p.id = auth.uid())
);
