DROP POLICY IF EXISTS "Users can delete own sheets" ON public.rpg_character_sheets;

CREATE POLICY "Users can delete own sheets"
ON public.rpg_character_sheets
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);