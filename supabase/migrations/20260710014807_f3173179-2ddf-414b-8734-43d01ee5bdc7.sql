
ALTER TABLE public.rpg_character_sheets
  ADD COLUMN IF NOT EXISTS hp_temporary integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS energy_max integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS xp_to_next_level integer NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS short_description text,
  ADD COLUMN IF NOT EXISTS notebooks_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS proficiencies_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS combat_abilities_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS melee_combat_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS ranged_combat_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS valuables_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS resistances_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS conditions_json jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.rpg_dice_rolls
  ADD COLUMN IF NOT EXISTS roll_type text NOT NULL DEFAULT 'custom';
