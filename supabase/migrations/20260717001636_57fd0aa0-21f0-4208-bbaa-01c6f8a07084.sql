
-- 1) Contact photos: enforce ownership on update/delete (path prefixed by auth.uid()).
DROP POLICY IF EXISTS "Approved update contact photos" ON storage.objects;
DROP POLICY IF EXISTS "Approved delete contact photos" ON storage.objects;

CREATE POLICY "Approved update own contact photos"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'contact-photos'
  AND is_approved(auth.uid())
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR has_role(auth.uid(), 'admin'::app_role)
  )
)
WITH CHECK (
  bucket_id = 'contact-photos'
  AND is_approved(auth.uid())
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR has_role(auth.uid(), 'admin'::app_role)
  )
);

CREATE POLICY "Approved delete own contact photos"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'contact-photos'
  AND is_approved(auth.uid())
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR has_role(auth.uid(), 'admin'::app_role)
  )
);

-- Also restrict upload path to own folder (defense in depth).
DROP POLICY IF EXISTS "Approved upload contact photos" ON storage.objects;
CREATE POLICY "Approved upload contact photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'contact-photos'
  AND is_approved(auth.uid())
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR has_role(auth.uid(), 'admin'::app_role)
  )
);

-- 2) Restrict overly broad 'public' role policies to 'authenticated'.
DROP POLICY IF EXISTS "ops missions update" ON public.operations_missions;
CREATE POLICY "ops missions update"
ON public.operations_missions FOR UPDATE TO authenticated
USING (
  auth.uid() = owner_id
  OR auth.uid() = created_by
  OR auth.uid() = ANY (collaborator_ids)
  OR has_role(auth.uid(), 'admin'::app_role)
)
WITH CHECK (
  (
    auth.uid() = owner_id
    OR auth.uid() = created_by
    OR auth.uid() = ANY (collaborator_ids)
    OR has_role(auth.uid(), 'admin'::app_role)
  )
  AND (
    (
      owner_id = (SELECT m.owner_id FROM public.operations_missions m WHERE m.id = operations_missions.id)
      AND created_by = (SELECT m.created_by FROM public.operations_missions m WHERE m.id = operations_missions.id)
      AND NOT (collaborator_ids IS DISTINCT FROM (SELECT m.collaborator_ids FROM public.operations_missions m WHERE m.id = operations_missions.id))
    )
    OR auth.uid() = (SELECT m.owner_id FROM public.operations_missions m WHERE m.id = operations_missions.id)
    OR auth.uid() = (SELECT m.created_by FROM public.operations_missions m WHERE m.id = operations_missions.id)
    OR has_role(auth.uid(), 'admin'::app_role)
  )
);

DROP POLICY IF EXISTS "Users update own profile fields" ON public.profiles;
CREATE POLICY "Users update own profile fields"
ON public.profiles FOR UPDATE TO authenticated
USING (id = auth.uid())
WITH CHECK (
  id = auth.uid()
  AND NOT (email IS DISTINCT FROM (SELECT p.email FROM public.profiles p WHERE p.id = auth.uid()))
  AND NOT (approved IS DISTINCT FROM (SELECT p.approved FROM public.profiles p WHERE p.id = auth.uid()))
);
