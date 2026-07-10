
-- important_links: hide entries with credentials from non-owners
DROP POLICY IF EXISTS "Approved users can view important links" ON public.important_links;
CREATE POLICY "Approved users can view important links"
  ON public.important_links
  FOR SELECT
  TO authenticated
  USING (
    public.is_approved(auth.uid())
    AND (
      (username IS NULL AND password IS NULL)
      OR created_by = auth.uid()
      OR public.has_role(auth.uid(), 'admin'::app_role)
    )
  );

-- rpg_character_sheets: require approval on INSERT
DROP POLICY IF EXISTS "Users can insert own sheets" ON public.rpg_character_sheets;
CREATE POLICY "Users can insert own sheets"
  ON public.rpg_character_sheets
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.is_approved(auth.uid()));

-- rpg_dice_rolls: require approval on INSERT
DROP POLICY IF EXISTS "Users can insert own rolls" ON public.rpg_dice_rolls;
CREATE POLICY "Users can insert own rolls"
  ON public.rpg_dice_rolls
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.is_approved(auth.uid()));
