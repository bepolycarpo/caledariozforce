DROP POLICY IF EXISTS quests_select_active_or_master ON public.quests;
CREATE POLICY quests_select_active_or_master ON public.quests
FOR SELECT TO authenticated
USING (
  ((status = 'active'::text) AND public.is_approved(auth.uid()))
  OR public.has_role(auth.uid(), 'master'::app_role)
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

DROP POLICY IF EXISTS "Users see own rolls and public rolls" ON public.rpg_dice_rolls;
CREATE POLICY "Users see own rolls and public rolls" ON public.rpg_dice_rolls
FOR SELECT TO authenticated
USING (
  auth.uid() = user_id
  OR (visibility = 'public'::text AND public.is_approved(auth.uid()))
  OR public.has_role(auth.uid(), 'admin'::app_role)
);