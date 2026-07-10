import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Save, User, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";
import { useRpgSheets, type CharacterSheet } from "@/hooks/use-rpg-sheets";
import { useRpgDice } from "@/hooks/use-rpg-dice";
import { PaperSheet, type PaperDraft, type PaperExtras } from "./PaperSheet";
import {
  buildDefaultProficiencies, DEFAULT_NOTEBOOKS, parseAndRoll,
  type AttributesJson, type CombatJson, type Weapon, type Equipment, type InvItem, type Skill,
  type NotesJson, type BodyDamageJson,
  type Notebook, type Proficiency, type CombatAbility, type MeleeCombatJson, type RangedCombatJson,
  type ValuablesJson, type ResistancesJson,
} from "@/lib/rpg";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  sheet: CharacterSheet | null;
}

/** Draft completo (extende PaperDraft com campos que persistimos mas não são exibidos na ficha física). */
type Draft = PaperDraft & {
  class_name: string;
  pronoun: string;
  avatar_url: string;
  defense: number;
  initiative: number;
  melee: MeleeCombatJson;
  ranged: RangedCombatJson;
  combat_abilities: CombatAbility[];
  equipment: Equipment[];
  skills: Skill[];
  proficiencies: Proficiency[];
  resistances: ResistancesJson;
  conditions: string[];
  notes: NotesJson;
};

function toDraft(s: CharacterSheet | null): Draft {
  const proficiencies = ((s as unknown as { proficiencies_json?: Proficiency[] })?.proficiencies_json ?? []) as Proficiency[];
  const notebooks = ((s as unknown as { notebooks_json?: Notebook[] })?.notebooks_json ?? []) as Notebook[];
  return {
    character_name: s?.character_name ?? "Novo personagem",
    player_name: s?.player_name ?? "",
    class_name: s?.class_name ?? "",
    level: s?.level ?? 1,
    origin: s?.origin ?? "",
    archetype: s?.archetype ?? "",
    pronoun: s?.pronoun ?? "",
    avatar_url: s?.avatar_url ?? "",
    description: s?.description ?? "",
    short_description: (s as unknown as { short_description?: string })?.short_description ?? "",
    hp_current: s?.hp_current ?? 10,
    hp_max: s?.hp_max ?? 10,
    hp_temporary: (s as unknown as { hp_temporary?: number })?.hp_temporary ?? 0,
    energy: s?.energy ?? 0,
    energy_max: (s as unknown as { energy_max?: number })?.energy_max ?? 0,
    defense: s?.defense ?? 0,
    initiative: s?.initiative ?? 0,
    movement: s?.movement ?? 9,
    luck: s?.luck ?? 0,
    xp: s?.xp ?? 0,
    xp_to_next_level: (s as unknown as { xp_to_next_level?: number })?.xp_to_next_level ?? 100,
    attributes: (s?.attributes_json as AttributesJson) ?? {},
    combat: ((s?.combat_json as CombatJson & PaperExtras) ?? {}) as CombatJson & PaperExtras,
    melee: ((s as unknown as { melee_combat_json?: MeleeCombatJson })?.melee_combat_json ?? {}) as MeleeCombatJson,
    ranged: ((s as unknown as { ranged_combat_json?: RangedCombatJson })?.ranged_combat_json ?? {}) as RangedCombatJson,
    combat_abilities: ((s as unknown as { combat_abilities_json?: CombatAbility[] })?.combat_abilities_json ?? []) as CombatAbility[],
    weapons: (s?.weapons_json as Weapon[]) ?? [],
    equipment: (s?.equipment_json as Equipment[]) ?? [],
    items: (s?.items_json as InvItem[]) ?? [],
    skills: (s?.skills_json as Skill[]) ?? [],
    notebooks: notebooks.length ? notebooks : DEFAULT_NOTEBOOKS,
    proficiencies: proficiencies.length ? proficiencies : buildDefaultProficiencies(),
    valuables: ((s as unknown as { valuables_json?: ValuablesJson })?.valuables_json ?? {}) as ValuablesJson,
    resistances: ((s as unknown as { resistances_json?: ResistancesJson })?.resistances_json ?? {}) as ResistancesJson,
    conditions: ((s as unknown as { conditions_json?: string[] })?.conditions_json ?? []) as string[],
    notes: (s?.notes_json as NotesJson) ?? {},
    body: (s?.body_damage_json as BodyDamageJson) ?? {},
  };
}

export function CharacterSheetDialog({ open, onOpenChange, sheet }: Props) {
  const { user, isAdmin } = useAuth();
  const { update } = useRpgSheets();
  const { record } = useRpgDice();
  const [draft, setDraft] = useState<Draft>(() => toDraft(sheet));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setDraft(toDraft(sheet));
  }, [open, sheet]);

  const canEdit = !!sheet && (sheet.user_id === user?.id || isAdmin);

  async function handleSave() {
    if (!sheet) return;
    try {
      setSaving(true);
      await update(sheet.id, {
        character_name: draft.character_name || "Sem nome",
        player_name: draft.player_name || null,
        class_name: draft.class_name || null,
        level: draft.level,
        origin: draft.origin || null,
        archetype: draft.archetype || null,
        pronoun: draft.pronoun || null,
        avatar_url: draft.avatar_url || null,
        description: draft.description || null,
        hp_current: draft.hp_current,
        hp_max: draft.hp_max,
        energy: draft.energy,
        defense: draft.defense,
        initiative: draft.initiative,
        movement: draft.movement,
        luck: draft.luck,
        xp: draft.xp,
        attributes_json: draft.attributes,
        combat_json: draft.combat,
        weapons_json: draft.weapons as never,
        equipment_json: draft.equipment as never,
        items_json: draft.items as never,
        skills_json: draft.skills as never,
        notes_json: draft.notes,
        body_damage_json: draft.body,
        hp_temporary: draft.hp_temporary,
        energy_max: draft.energy_max,
        xp_to_next_level: draft.xp_to_next_level,
        short_description: draft.short_description || null,
        notebooks_json: draft.notebooks as never,
        proficiencies_json: draft.proficiencies as never,
        combat_abilities_json: draft.combat_abilities as never,
        melee_combat_json: draft.melee as never,
        ranged_combat_json: draft.ranged as never,
        valuables_json: draft.valuables as never,
        resistances_json: draft.resistances as never,
        conditions_json: draft.conditions as never,
      } as never);
      toast.success("Ficha salva.");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRoll(formula: string, label?: string, rollType?: string) {
    try {
      const bd = parseAndRoll(formula);
      await record(bd, "public", { characterSheetId: sheet?.id, note: label, rollType });
      toast.success(`🎲 ${label ?? formula}: ${bd.total}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Fórmula inválida");
    }
  }

  if (!sheet) return null;

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  // PaperSheet só conhece PaperDraft, mas Draft o estende — cast seguro.
  const paperSet = <K extends keyof PaperDraft>(k: K, v: PaperDraft[K]) => set(k as keyof Draft, v as never);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[95vh] overflow-hidden flex flex-col p-0 bg-[#efe9d6]">
        {/* Cabeçalho compacto */}
        <div className="relative bg-black text-[#fdfaf1] border-b-4 border-black px-5 py-3">
          <DialogHeader className="relative">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-md border-2 border-[#fdfaf1] bg-[#111] overflow-hidden flex items-center justify-center shrink-0">
                {draft.avatar_url ? <img src={draft.avatar_url} alt="" className="h-full w-full object-cover" />
                  : <User className="h-6 w-6 text-[#fdfaf1]/70" />}
              </div>
              <div className="min-w-0 flex-1">
                <DialogTitle className="font-display text-lg truncate uppercase tracking-wider">
                  Ficha · {draft.character_name || "Sem nome"}
                </DialogTitle>
                <DialogDescription className="text-[#fdfaf1]/70 text-xs">
                  Ficha ZFORCE fiel à versão impressa · edite qualquer campo · rolagens registram no histórico
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-y-auto">
          <PaperSheet draft={draft as PaperDraft} set={paperSet} onRoll={handleRoll} canEdit={canEdit} />
        </div>

        <DialogFooter className="p-3 border-t-4 border-black bg-[#efe9d6] gap-2">
          <Button variant="outline" onClick={() => window.print()} className="rounded-full border-black">
            <Printer className="h-4 w-4 mr-1.5" /> Imprimir / PDF
          </Button>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Fechar</Button>
          <Button onClick={handleSave} disabled={saving || !canEdit} className="rounded-full">
            <Save className="h-4 w-4 mr-1.5" /> {saving ? "Salvando…" : "Salvar ficha"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
