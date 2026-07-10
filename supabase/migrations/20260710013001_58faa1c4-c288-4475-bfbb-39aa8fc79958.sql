
-- =========================
-- RPG Character Sheets
-- =========================
CREATE TABLE public.rpg_character_sheets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  character_name TEXT NOT NULL DEFAULT 'Novo personagem',
  player_name TEXT,
  class_name TEXT,
  level INT NOT NULL DEFAULT 1,
  origin TEXT,
  archetype TEXT,
  pronoun TEXT,
  avatar_url TEXT,
  description TEXT,
  hp_current INT NOT NULL DEFAULT 10,
  hp_max INT NOT NULL DEFAULT 10,
  energy INT NOT NULL DEFAULT 0,
  defense INT NOT NULL DEFAULT 0,
  initiative INT NOT NULL DEFAULT 0,
  movement INT NOT NULL DEFAULT 6,
  luck INT NOT NULL DEFAULT 0,
  xp INT NOT NULL DEFAULT 0,
  attributes_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  combat_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  weapons_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  equipment_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  skills_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  body_damage_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.rpg_character_sheets TO authenticated;
GRANT ALL ON public.rpg_character_sheets TO service_role;

ALTER TABLE public.rpg_character_sheets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own sheets"
  ON public.rpg_character_sheets FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can insert own sheets"
  ON public.rpg_character_sheets FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sheets"
  ON public.rpg_character_sheets FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own sheets"
  ON public.rpg_character_sheets FOR DELETE TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_update_rpg_sheets_updated_at
  BEFORE UPDATE ON public.rpg_character_sheets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_rpg_sheets_user ON public.rpg_character_sheets(user_id);

-- =========================
-- RPG Dice Rolls
-- =========================
CREATE TABLE public.rpg_dice_rolls (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  character_sheet_id UUID REFERENCES public.rpg_character_sheets(id) ON DELETE SET NULL,
  formula TEXT NOT NULL,
  dice_results_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  modifier INT NOT NULL DEFAULT 0,
  total INT NOT NULL DEFAULT 0,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','private')),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, DELETE ON public.rpg_dice_rolls TO authenticated;
GRANT ALL ON public.rpg_dice_rolls TO service_role;

ALTER TABLE public.rpg_dice_rolls ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own rolls and public rolls"
  ON public.rpg_dice_rolls FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR visibility = 'public'
    OR public.has_role(auth.uid(), 'admin'::app_role)
  );

CREATE POLICY "Users can insert own rolls"
  ON public.rpg_dice_rolls FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own rolls"
  ON public.rpg_dice_rolls FOR DELETE TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX idx_rpg_rolls_user ON public.rpg_dice_rolls(user_id);
CREATE INDEX idx_rpg_rolls_created ON public.rpg_dice_rolls(created_at DESC);
