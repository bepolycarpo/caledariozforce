import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Save, Plus, Trash2, User, Heart, Shield, Zap, Sparkles, Swords, Package, Backpack,
  BookOpen, ScrollText, HeartPulse, Dices, Coins, Target, Activity, NotebookPen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { useRpgSheets, type CharacterSheet } from "@/hooks/use-rpg-sheets";
import { useRpgDice } from "@/hooks/use-rpg-dice";
import {
  RPG_CLASSES, RPG_ATTRIBUTES, BODY_PARTS, BODY_CONDITION_META,
  attrMod, formatMod, computeDerived,
  buildDefaultProficiencies, DEFAULT_NOTEBOOKS,
  type AttrKey, type AttributesJson, type CombatJson, type Weapon, type Equipment, type InvItem, type Skill,
  type NotesJson, type BodyDamageJson, type BodyCondition, type BodyKey,
  type Notebook, type Proficiency, type CombatAbility, type MeleeCombatJson, type RangedCombatJson,
  type ValuablesJson, type ResistancesJson, type Rarity,
  newId, parseAndRoll,
} from "@/lib/rpg";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  sheet: CharacterSheet | null;
}

type Draft = {
  character_name: string;
  player_name: string;
  class_name: string;
  level: number;
  origin: string;
  archetype: string;
  pronoun: string;
  avatar_url: string;
  description: string;
  short_description: string;
  hp_current: number;
  hp_max: number;
  hp_temporary: number;
  energy: number;
  energy_max: number;
  defense: number;
  initiative: number;
  movement: number;
  luck: number;
  xp: number;
  xp_to_next_level: number;
  attributes: AttributesJson;
  combat: CombatJson;
  melee: MeleeCombatJson;
  ranged: RangedCombatJson;
  combat_abilities: CombatAbility[];
  weapons: Weapon[];
  equipment: Equipment[];
  items: InvItem[];
  skills: Skill[];
  notebooks: Notebook[];
  proficiencies: Proficiency[];
  valuables: ValuablesJson;
  resistances: ResistancesJson;
  conditions: string[];
  notes: NotesJson;
  body: BodyDamageJson;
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
    movement: s?.movement ?? 6,
    luck: s?.luck ?? 0,
    xp: s?.xp ?? 0,
    xp_to_next_level: (s as unknown as { xp_to_next_level?: number })?.xp_to_next_level ?? 100,
    attributes: (s?.attributes_json as AttributesJson) ?? {},
    combat: (s?.combat_json as CombatJson) ?? {},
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
  const [tab, setTab] = useState("identity");

  useEffect(() => {
    if (open) {
      setDraft(toDraft(sheet));
      setTab("identity");
    }
  }, [open, sheet]);

  const canEdit = !!sheet && (sheet.user_id === user?.id || isAdmin);

  const hpPct = useMemo(
    () => Math.max(0, Math.min(100, (draft.hp_current / Math.max(1, draft.hp_max)) * 100)),
    [draft.hp_current, draft.hp_max],
  );
  const xpPct = useMemo(
    () => Math.max(0, Math.min(100, (draft.xp / Math.max(1, draft.xp_to_next_level)) * 100)),
    [draft.xp, draft.xp_to_next_level],
  );

  const derived = useMemo(
    () => computeDerived(draft.attributes, draft.level, draft.combat),
    [draft.attributes, draft.level, draft.combat],
  );

  // Totais combate melee/ranged (com base_bonus + atributo escolhido + proficiência + nível)
  const meleeAttr = draft.melee.attr ?? "for";
  const rangedAttr = draft.ranged.attr ?? "des";
  const meleeTotal =
    (draft.melee.base_bonus ?? 0) + attrMod(draft.attributes[meleeAttr]) +
    (draft.melee.proficiency ?? 0) + draft.level;
  const rangedTotal =
    (draft.ranged.base_bonus ?? 0) + attrMod(draft.attributes[rangedAttr]) +
    (draft.ranged.proficiency ?? 0) + draft.level;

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
        // novos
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

  async function rollDamage(formula: string, label?: string, rollType?: string) {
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[92vh] overflow-hidden flex flex-col p-0">
        {/* Cabeçalho premium */}
        <div className="relative overflow-hidden bg-gradient-to-br from-primary/20 via-primary/5 to-transparent border-b border-border/70 p-5 pb-4">
          <div aria-hidden className="pointer-events-none absolute -top-16 -right-10 h-40 w-40 rounded-full bg-primary/20 blur-3xl" />
          <DialogHeader className="relative">
            <div className="flex items-start gap-4">
              <div className="h-16 w-16 rounded-xl border border-border/70 bg-card/80 overflow-hidden flex items-center justify-center shrink-0 shadow-premium-sm">
                {draft.avatar_url ? (
                  <img src={draft.avatar_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <User className="h-8 w-8 text-muted-foreground" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <DialogTitle className="font-display text-xl sm:text-2xl truncate">
                  {draft.character_name || "Sem nome"}
                </DialogTitle>
                <DialogDescription className="mt-0.5">
                  {draft.class_name || "Sem poder"} · Nível {draft.level}
                  {draft.player_name && ` · 🎭 ${draft.player_name}`}
                </DialogDescription>
                <div className="mt-2 flex flex-wrap gap-2">
                  <StatChip icon={Heart} tone="text-destructive" label="Vida" value={`${draft.hp_current}/${draft.hp_max}${draft.hp_temporary ? ` (+${draft.hp_temporary})` : ""}`} />
                  <StatChip icon={Shield} tone="text-sky-500" label="CA" value={derived.armorClass} />
                  <StatChip icon={Zap} tone="text-amber-500" label="Energia" value={`${draft.energy}/${draft.energy_max || "∞"}`} />
                  <StatChip icon={Sparkles} tone="text-primary" label="XP" value={`${draft.xp}/${draft.xp_to_next_level}`} />
                  <StatChip icon={Sparkles} tone="text-emerald-500" label="Inic." value={formatMod(derived.initiative)} />
                </div>
                {/* Barras HP e XP */}
                <div className="mt-2 space-y-1">
                  <ProgressBar pct={hpPct} tone={hpPct > 60 ? "bg-emerald-500" : hpPct > 25 ? "bg-amber-500" : "bg-destructive"} />
                  <ProgressBar pct={xpPct} tone="bg-primary" label="XP" />
                </div>
              </div>
            </div>
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="flex flex-wrap gap-1 h-auto bg-muted/50 p-1 rounded-xl">
              <TabsTrigger value="identity"><User className="h-3.5 w-3.5 mr-1" /> Identidade</TabsTrigger>
              <TabsTrigger value="status"><HeartPulse className="h-3.5 w-3.5 mr-1" /> Status</TabsTrigger>
              <TabsTrigger value="attrs"><Sparkles className="h-3.5 w-3.5 mr-1" /> Atributos</TabsTrigger>
              <TabsTrigger value="combat"><Swords className="h-3.5 w-3.5 mr-1" /> Combate</TabsTrigger>
              <TabsTrigger value="weapons"><Target className="h-3.5 w-3.5 mr-1" /> Armas</TabsTrigger>
              <TabsTrigger value="equipment"><Backpack className="h-3.5 w-3.5 mr-1" /> Equipamentos</TabsTrigger>
              <TabsTrigger value="items"><Package className="h-3.5 w-3.5 mr-1" /> Inventário</TabsTrigger>
              <TabsTrigger value="skills"><BookOpen className="h-3.5 w-3.5 mr-1" /> Habilidades</TabsTrigger>
              <TabsTrigger value="notebooks"><NotebookPen className="h-3.5 w-3.5 mr-1" /> Cadernos</TabsTrigger>
              <TabsTrigger value="proficiencies"><Activity className="h-3.5 w-3.5 mr-1" /> Perícias</TabsTrigger>
              <TabsTrigger value="valuables"><Coins className="h-3.5 w-3.5 mr-1" /> Valores</TabsTrigger>
              <TabsTrigger value="notes"><ScrollText className="h-3.5 w-3.5 mr-1" /> Anotações</TabsTrigger>
              <TabsTrigger value="body"><HeartPulse className="h-3.5 w-3.5 mr-1" /> Dano corporal</TabsTrigger>
            </TabsList>

            {/* IDENTIDADE */}
            <TabsContent value="identity" className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nome do personagem" value={draft.character_name} onChange={(v) => set("character_name", v)} />
                <Field label="Nome do jogador" value={draft.player_name} onChange={(v) => set("player_name", v)} />
                <div>
                  <Label className="text-xs">Poder</Label>
                  <Select value={draft.class_name || "__none__"} onValueChange={(v) => set("class_name", v === "__none__" ? "" : v)}>
                    <SelectTrigger className="h-9"><SelectValue placeholder="Selecionar poder" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Sem poder</SelectItem>
                      {RPG_CLASSES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <NumField label="Nível" value={draft.level} onChange={(v) => set("level", v)} min={1} />
                <Field label="Origem" value={draft.origin} onChange={(v) => set("origin", v)} />
                <Field label="Arquétipo" value={draft.archetype} onChange={(v) => set("archetype", v)} />
                <Field label="Pronome (opcional)" value={draft.pronoun} onChange={(v) => set("pronoun", v)} />
                <Field label="URL do avatar (opcional)" value={draft.avatar_url} onChange={(v) => set("avatar_url", v)} placeholder="https://…" />
              </div>
              <div>
                <Label className="text-xs">Descrição curta</Label>
                <Input value={draft.short_description} onChange={(e) => set("short_description", e.target.value)} placeholder="Uma frase que resume o personagem" />
              </div>
              <div>
                <Label className="text-xs">Descrição completa</Label>
                <Textarea rows={3} value={draft.description} onChange={(e) => set("description", e.target.value)} />
              </div>
            </TabsContent>

            {/* STATUS */}
            <TabsContent value="status" className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <NumField label="Vida atual (HP)" value={draft.hp_current} onChange={(v) => set("hp_current", v)} />
                <NumField label="Vida máxima" value={draft.hp_max} onChange={(v) => set("hp_max", v)} min={1} />
                <NumField label="HP temporário" value={draft.hp_temporary} onChange={(v) => set("hp_temporary", v)} />
                <NumField label="Energia atual" value={draft.energy} onChange={(v) => set("energy", v)} />
                <NumField label="Energia máxima" value={draft.energy_max} onChange={(v) => set("energy_max", v)} />
                <NumField label="Deslocamento" value={draft.movement} onChange={(v) => set("movement", v)} />
                <NumField label="Sorte" value={draft.luck} onChange={(v) => set("luck", v)} />
                <NumField label="XP" value={draft.xp} onChange={(v) => set("xp", v)} />
                <NumField label="XP p/ próximo nível" value={draft.xp_to_next_level} onChange={(v) => set("xp_to_next_level", v)} min={1} />
              </div>

              {/* Condições */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Condições</h4>
                  <ConditionAdder onAdd={(v) => set("conditions", [...draft.conditions, v])} />
                </div>
                <div className="flex flex-wrap gap-2 min-h-8">
                  {draft.conditions.length === 0 && <span className="text-xs text-muted-foreground">Sem condições ativas.</span>}
                  {draft.conditions.map((c, i) => (
                    <span key={`${c}-${i}`} className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-semibold">
                      {c}
                      <button
                        type="button"
                        onClick={() => set("conditions", draft.conditions.filter((_, idx) => idx !== i))}
                        className="text-muted-foreground hover:text-destructive"
                      >×</button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Resistências */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">Resistências</h4>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Field label="Física" value={draft.resistances.physical ?? ""} onChange={(v) => set("resistances", { ...draft.resistances, physical: v })} />
                  <Field label="Mental" value={draft.resistances.mental ?? ""} onChange={(v) => set("resistances", { ...draft.resistances, mental: v })} />
                  <Field label="Mágica" value={draft.resistances.magical ?? ""} onChange={(v) => set("resistances", { ...draft.resistances, magical: v })} />
                  <Field label="Tecnológica" value={draft.resistances.tech ?? ""} onChange={(v) => set("resistances", { ...draft.resistances, tech: v })} />
                  <Field label="Social" value={draft.resistances.social ?? ""} onChange={(v) => set("resistances", { ...draft.resistances, social: v })} />
                  <Field label="Emocional" value={draft.resistances.emotional ?? ""} onChange={(v) => set("resistances", { ...draft.resistances, emotional: v })} />
                </div>
              </div>

              {/* Derivados */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Derivados (auto)</h4>
                  <span className="text-[10px] text-muted-foreground">Recalcula com atributos, nível ou bônus.</span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  <DerivedFormula
                    label="Vida máx. sugerida"
                    parts={[
                      { k: "Base", v: draft.combat.hp_base ?? 10, editable: true, onChange: (v) => set("combat", { ...draft.combat, hp_base: v }) },
                      { k: "MOD.CON × Nível", v: attrMod(draft.attributes.con) * Math.max(1, draft.level) },
                      { k: "Bônus", v: draft.combat.hp_bonus ?? 0, editable: true, onChange: (v) => set("combat", { ...draft.combat, hp_bonus: v }) },
                    ]}
                    total={derived.hpAuto}
                    action={{ label: "Aplicar em HP máx", onClick: () => set("hp_max", derived.hpAuto) }}
                  />
                  <DerivedFormula label="Iniciativa" parts={[
                    { k: "MOD.DES", v: attrMod(draft.attributes.des) },
                    { k: "Nível", v: draft.level },
                    { k: "Bônus", v: draft.combat.initiative_bonus ?? 0, editable: true, onChange: (v) => set("combat", { ...draft.combat, initiative_bonus: v }) },
                  ]} total={derived.initiative} />
                  <DerivedFormula label="Percepção" parts={[
                    { k: "MOD.SAB", v: attrMod(draft.attributes.sab) },
                    { k: "Nível", v: draft.level },
                    { k: "Bônus", v: draft.combat.perception_bonus ?? 0, editable: true, onChange: (v) => set("combat", { ...draft.combat, perception_bonus: v }) },
                  ]} total={derived.perception} />
                  <DerivedFormula label="Resistência física" parts={[
                    { k: "MOD.CON", v: attrMod(draft.attributes.con) },
                    { k: "Nível", v: draft.level },
                    { k: "Bônus", v: draft.combat.res_physical_bonus ?? 0, editable: true, onChange: (v) => set("combat", { ...draft.combat, res_physical_bonus: v }) },
                  ]} total={derived.resPhysical} />
                  <DerivedFormula label="Resistência mágica" parts={[
                    { k: "MOD.SAB", v: attrMod(draft.attributes.sab) },
                    { k: "Nível", v: draft.level },
                    { k: "Bônus", v: draft.combat.res_magical_bonus ?? 0, editable: true, onChange: (v) => set("combat", { ...draft.combat, res_magical_bonus: v }) },
                  ]} total={derived.resMagical} />
                  <ArmorClassCard
                    mod={attrMod(draft.attributes.des)}
                    bonus={draft.combat.ac_bonus ?? 0}
                    onBonusChange={(v) => set("combat", { ...draft.combat, ac_bonus: v })}
                    total={derived.armorClass}
                  />
                </div>
              </div>
            </TabsContent>

            {/* ATRIBUTOS */}
            <TabsContent value="attrs" className="mt-4 space-y-3">
              <div className="text-xs text-muted-foreground">
                Ajuste o valor — o <strong>modificador</strong> e todos os stats derivados
                (CA, iniciativa, ataques, resistências, perícias) recalculam automaticamente.
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                {RPG_ATTRIBUTES.map(({ key, label }) => {
                  const val = draft.attributes[key as AttrKey] ?? 10;
                  const mod = attrMod(val);
                  return (
                    <div
                      key={key}
                      className="relative rounded-xl border border-border/70 bg-gradient-to-b from-card to-card/60 p-3 text-center shadow-premium-sm hover:border-primary/50 transition"
                    >
                      <div className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">{label}</div>
                      <input
                        type="number"
                        value={val}
                        onChange={(e) => set("attributes", { ...draft.attributes, [key]: parseInt(e.target.value || "0", 10) })}
                        className="w-full mt-1 text-center bg-transparent text-3xl font-display font-bold tabular-nums focus:outline-none"
                      />
                      <div className={`mx-auto mt-1 inline-flex items-center justify-center rounded-lg border-2 min-w-14 px-2 py-1 text-sm font-display font-bold tabular-nums ${
                        mod > 0 ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : mod < 0 ? "border-destructive/60 bg-destructive/10 text-destructive"
                        : "border-primary/40 bg-primary/10 text-primary"
                      }`}>
                        {formatMod(mod)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </TabsContent>

            {/* COMBATE */}
            <TabsContent value="combat" className="mt-4 space-y-4">
              {/* Corpo a corpo */}
              <CombatBlock
                title="Corpo a corpo"
                icon={Swords}
                attrKey={meleeAttr}
                onAttrChange={(a) => set("melee", { ...draft.melee, attr: a })}
                block={draft.melee}
                onChange={(b) => set("melee", b)}
                mod={attrMod(draft.attributes[meleeAttr])}
                level={draft.level}
                total={meleeTotal}
                onRoll={() => rollDamage(`1d20${meleeTotal >= 0 ? "+" : ""}${meleeTotal}`, "Ataque corpo a corpo", "attack_melee")}
                onRollDamage={() => draft.melee.damage && rollDamage(draft.melee.damage, "Dano corpo a corpo", "damage")}
              />
              {/* À distância */}
              <CombatBlock
                title="Ataque à distância"
                icon={Target}
                attrKey={rangedAttr}
                onAttrChange={(a) => set("ranged", { ...draft.ranged, attr: a })}
                block={draft.ranged}
                onChange={(b) => set("ranged", b)}
                mod={attrMod(draft.attributes[rangedAttr])}
                level={draft.level}
                total={rangedTotal}
                showRange
                onRoll={() => rollDamage(`1d20${rangedTotal >= 0 ? "+" : ""}${rangedTotal}`, "Ataque à distância", "attack_ranged")}
                onRollDamage={() => draft.ranged.damage && rollDamage(draft.ranged.damage, "Dano à distância", "damage")}
              />

              {/* Outras habilidades de combate */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
                  Outras habilidades de combate
                </h4>
                <RowList
                  items={draft.combat_abilities}
                  onChange={(v) => set("combat_abilities", v)}
                  emptyLabel="Nenhuma habilidade cadastrada."
                  addLabel="Adicionar habilidade"
                  newItem={() => ({ id: newId(), name: "", type: "corpo" }) as CombatAbility}
                  render={(ab, upd, del) => (
                    <div className="grid gap-2 sm:grid-cols-6">
                      <Input className="sm:col-span-2" placeholder="Nome" value={ab.name} onChange={(e) => upd({ ...ab, name: e.target.value })} />
                      <Input placeholder="Bônus" value={ab.bonus ?? ""} onChange={(e) => upd({ ...ab, bonus: e.target.value })} />
                      <div className="flex items-center gap-1">
                        <Input placeholder="Dano" value={ab.damage ?? ""} onChange={(e) => upd({ ...ab, damage: e.target.value })} />
                        {ab.damage && (
                          <Button type="button" size="icon" variant="ghost" onClick={() => rollDamage(ab.damage!, ab.name, "damage")}>
                            <Dices className="h-4 w-4 text-primary" />
                          </Button>
                        )}
                      </div>
                      <Input placeholder="Crítico" value={ab.critical ?? ""} onChange={(e) => upd({ ...ab, critical: e.target.value })} />
                      <Select value={ab.type ?? "corpo"} onValueChange={(v) => upd({ ...ab, type: v as CombatAbility["type"] })}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="corpo">Corpo a corpo</SelectItem>
                          <SelectItem value="distancia">Distância</SelectItem>
                          <SelectItem value="defesa">Defesa</SelectItem>
                          <SelectItem value="suporte">Suporte</SelectItem>
                          <SelectItem value="especial">Especial</SelectItem>
                        </SelectContent>
                      </Select>
                      <Textarea rows={1} className="sm:col-span-5" placeholder="Observações" value={ab.notes ?? ""} onChange={(e) => upd({ ...ab, notes: e.target.value })} />
                      <Button variant="ghost" size="icon" onClick={del} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  )}
                />
              </div>
            </TabsContent>

            {/* ARMAS */}
            <TabsContent value="weapons" className="mt-4">
              <RowList
                items={draft.weapons}
                onChange={(v) => set("weapons", v)}
                emptyLabel="Nenhuma arma cadastrada."
                addLabel="Adicionar arma"
                newItem={() => ({ id: newId(), name: "", equipped: false }) as Weapon}
                render={(w, upd, del) => (
                  <div className="grid gap-2 sm:grid-cols-6">
                    <Input className="sm:col-span-2" placeholder="Nome" value={w.name} onChange={(e) => upd({ ...w, name: e.target.value })} />
                    <Input placeholder="Tipo" value={w.type ?? ""} onChange={(e) => upd({ ...w, type: e.target.value })} />
                    <div className="flex items-center gap-1">
                      <Input placeholder="Dano (1d6+1)" value={w.damage ?? ""} onChange={(e) => upd({ ...w, damage: e.target.value })} />
                      {w.damage && (
                        <Button type="button" size="icon" variant="ghost" title="Rolar" onClick={() => rollDamage(w.damage!, w.name, "damage")}>
                          <Dices className="h-4 w-4 text-primary" />
                        </Button>
                      )}
                    </div>
                    <Input placeholder="Alcance" value={w.range ?? ""} onChange={(e) => upd({ ...w, range: e.target.value })} />
                    <Input placeholder="Bônus" value={w.bonus ?? ""} onChange={(e) => upd({ ...w, bonus: e.target.value })} />
                    <Input placeholder="Crítico" value={w.critical ?? ""} onChange={(e) => upd({ ...w, critical: e.target.value })} />
                    <Input placeholder="Munição" value={w.ammo ?? ""} onChange={(e) => upd({ ...w, ammo: e.target.value })} />
                    <label className="flex items-center gap-2 text-xs font-medium">
                      <Checkbox checked={!!w.equipped} onCheckedChange={(v) => upd({ ...w, equipped: !!v })} />
                      Equipada
                    </label>
                    <Textarea rows={1} className="sm:col-span-5" placeholder="Descrição" value={w.description ?? ""} onChange={(e) => upd({ ...w, description: e.target.value })} />
                    <Button variant="ghost" size="icon" onClick={del} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                )}
              />
            </TabsContent>

            {/* EQUIPAMENTOS */}
            <TabsContent value="equipment" className="mt-4">
              <RowList
                items={draft.equipment}
                onChange={(v) => set("equipment", v)}
                emptyLabel="Nenhum equipamento cadastrado."
                addLabel="Adicionar equipamento"
                newItem={() => ({ id: newId(), name: "", quantity: 1 }) as Equipment}
                render={(it, upd, del) => (
                  <div className="grid gap-2 sm:grid-cols-6">
                    <Input className="sm:col-span-2" placeholder="Nome" value={it.name} onChange={(e) => upd({ ...it, name: e.target.value })} />
                    <Input placeholder="Categoria" value={it.category ?? ""} onChange={(e) => upd({ ...it, category: e.target.value })} />
                    <Input type="number" placeholder="Qtd" value={it.quantity ?? 1} onChange={(e) => upd({ ...it, quantity: parseInt(e.target.value || "0", 10) })} />
                    <Input placeholder="Peso" value={it.weight ?? ""} onChange={(e) => upd({ ...it, weight: e.target.value })} />
                    <Textarea rows={1} className="sm:col-span-5" placeholder="Descrição" value={it.description ?? ""} onChange={(e) => upd({ ...it, description: e.target.value })} />
                    <Button variant="ghost" size="icon" onClick={del} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                )}
              />
            </TabsContent>

            {/* INVENTÁRIO */}
            <TabsContent value="items" className="mt-4">
              <RowList
                items={draft.items}
                onChange={(v) => set("items", v)}
                emptyLabel="Nenhum item cadastrado."
                addLabel="Adicionar item"
                newItem={() => ({ id: newId(), name: "", quantity: 1, rarity: "comum" }) as InvItem}
                render={(it, upd, del) => (
                  <div className="grid gap-2 sm:grid-cols-6">
                    <Input className="sm:col-span-2" placeholder="Nome" value={it.name} onChange={(e) => upd({ ...it, name: e.target.value })} />
                    <Select value={it.category ?? "equipamento"} onValueChange={(v) => upd({ ...it, category: v })}>
                      <SelectTrigger className="h-9"><SelectValue placeholder="Categoria" /></SelectTrigger>
                      <SelectContent>
                        {["equipamento","consumível","ferramenta","relíquia","documento","item mágico","item tecnológico","outro"].map((c) => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input type="number" placeholder="Qtd" value={it.quantity ?? 1} onChange={(e) => upd({ ...it, quantity: parseInt(e.target.value || "0", 10) })} />
                    <Input placeholder="Peso" value={it.weight ?? ""} onChange={(e) => upd({ ...it, weight: e.target.value })} />
                    <Select value={it.rarity ?? "comum"} onValueChange={(v) => upd({ ...it, rarity: v as Rarity })}>
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="comum">Comum</SelectItem>
                        <SelectItem value="incomum">Incomum</SelectItem>
                        <SelectItem value="raro">Raro</SelectItem>
                        <SelectItem value="epico">Épico</SelectItem>
                        <SelectItem value="lendario">Lendário</SelectItem>
                      </SelectContent>
                    </Select>
                    <label className="flex items-center gap-2 text-xs font-medium">
                      <Checkbox checked={!!it.equipped} onCheckedChange={(v) => upd({ ...it, equipped: !!v })} />
                      Equipado
                    </label>
                    <Textarea rows={1} className="sm:col-span-5" placeholder="Descrição" value={it.description ?? ""} onChange={(e) => upd({ ...it, description: e.target.value })} />
                    <Button variant="ghost" size="icon" onClick={del} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                )}
              />
            </TabsContent>

            {/* HABILIDADES */}
            <TabsContent value="skills" className="mt-4">
              <RowList
                items={draft.skills}
                onChange={(v) => set("skills", v)}
                emptyLabel="Nenhuma habilidade cadastrada."
                addLabel="Adicionar habilidade"
                newItem={() => ({ id: newId(), name: "", usage: "ativa", uses: "livre" }) as Skill}
                render={(sk, upd, del) => (
                  <div className="grid gap-2 sm:grid-cols-6">
                    <Input className="sm:col-span-2" placeholder="Nome" value={sk.name} onChange={(e) => upd({ ...sk, name: e.target.value })} />
                    <Input placeholder="Tipo" value={sk.type ?? ""} onChange={(e) => upd({ ...sk, type: e.target.value })} />
                    <Input placeholder="Custo" value={sk.cost ?? ""} onChange={(e) => upd({ ...sk, cost: e.target.value })} />
                    <div className="flex items-center gap-1">
                      <Input placeholder="Dado (ex: 2d6)" value={sk.dice ?? ""} onChange={(e) => upd({ ...sk, dice: e.target.value })} />
                      {sk.dice && (
                        <Button type="button" size="icon" variant="ghost" onClick={() => rollDamage(sk.dice!, sk.name, "skill")}>
                          <Dices className="h-4 w-4 text-primary" />
                        </Button>
                      )}
                    </div>
                    <Select value={sk.usage ?? "ativa"} onValueChange={(v) => upd({ ...sk, usage: v as Skill["usage"] })}>
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="passiva">Passiva</SelectItem>
                        <SelectItem value="ativa">Ativa</SelectItem>
                        <SelectItem value="diaria">Diária</SelectItem>
                        <SelectItem value="especial">Especial</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={sk.uses ?? "livre"} onValueChange={(v) => upd({ ...sk, uses: v })}>
                      <SelectTrigger className="h-9"><SelectValue placeholder="Limite de uso" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="livre">Livre</SelectItem>
                        <SelectItem value="1 por cena">1 por cena</SelectItem>
                        <SelectItem value="1 por dia">1 por dia</SelectItem>
                        <SelectItem value="semanal">Semanal</SelectItem>
                        <SelectItem value="especial">Especial</SelectItem>
                      </SelectContent>
                    </Select>
                    <Textarea rows={2} className="sm:col-span-3" placeholder="Descrição" value={sk.description ?? ""} onChange={(e) => upd({ ...sk, description: e.target.value })} />
                    <Textarea rows={2} className="sm:col-span-3" placeholder="Efeito mecânico" value={sk.effect ?? ""} onChange={(e) => upd({ ...sk, effect: e.target.value })} />
                    <Textarea rows={1} className="sm:col-span-5" placeholder="Observações" value={sk.notes ?? ""} onChange={(e) => upd({ ...sk, notes: e.target.value })} />
                    <Button variant="ghost" size="icon" onClick={del} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                )}
              />
            </TabsContent>

            {/* CADERNOS */}
            <TabsContent value="notebooks" className="mt-4 space-y-3">
              <div className="text-xs text-muted-foreground">
                Cadernos para anotações longas: habilidades, evolução, regras e detalhes narrativos.
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {draft.notebooks.map((nb, idx) => (
                  <div key={nb.id} className="rounded-xl border border-border/70 bg-card/60 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Input
                        className="h-8 font-display font-semibold"
                        value={nb.name}
                        onChange={(e) => set("notebooks", draft.notebooks.map((x, i) => i === idx ? { ...x, name: e.target.value } : x))}
                      />
                      <Button variant="ghost" size="icon" className="text-destructive shrink-0"
                        onClick={() => set("notebooks", draft.notebooks.filter((_, i) => i !== idx))}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Input placeholder="Nome da habilidade / anotação"
                        value={nb.ability_name ?? ""}
                        onChange={(e) => set("notebooks", draft.notebooks.map((x, i) => i === idx ? { ...x, ability_name: e.target.value } : x))}
                      />
                      <Input placeholder="Custo gasto"
                        value={nb.cost ?? ""}
                        onChange={(e) => set("notebooks", draft.notebooks.map((x, i) => i === idx ? { ...x, cost: e.target.value } : x))}
                      />
                    </div>
                    <Textarea rows={5} placeholder="Descrição, regras, detalhes, evolução…"
                      value={nb.text ?? ""}
                      onChange={(e) => set("notebooks", draft.notebooks.map((x, i) => i === idx ? { ...x, text: e.target.value } : x))}
                    />
                  </div>
                ))}
              </div>
              <Button size="sm" variant="outline" className="rounded-full"
                onClick={() => set("notebooks", [...draft.notebooks, { id: newId(), name: `Caderno ${draft.notebooks.length + 1}` }])}
              >
                <Plus className="h-4 w-4 mr-1.5" /> Adicionar caderno
              </Button>
            </TabsContent>

            {/* PERÍCIAS */}
            <TabsContent value="proficiencies" className="mt-4 space-y-2">
              <div className="text-xs text-muted-foreground">
                Total = MOD.atributo + Nível (se treinado) + Bônus. Ative <em>treinado</em> nas perícias em que o personagem tem prática.
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {draft.proficiencies.map((pf, idx) => {
                  const attr = pf.attr ?? "int";
                  const m = attrMod(draft.attributes[attr]);
                  const total = m + (pf.trained ? draft.level : 0) + (pf.bonus ?? 0);
                  return (
                    <div key={pf.id} className="rounded-xl border border-border/70 bg-card/60 p-2.5 flex items-center gap-2">
                      <Input
                        className="h-8 flex-1 min-w-0 font-semibold"
                        value={pf.name}
                        onChange={(e) => set("proficiencies", draft.proficiencies.map((x, i) => i === idx ? { ...x, name: e.target.value } : x))}
                      />
                      <Select value={attr} onValueChange={(v) => set("proficiencies", draft.proficiencies.map((x, i) => i === idx ? { ...x, attr: v as AttrKey } : x))}>
                        <SelectTrigger className="h-8 w-[86px] text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {RPG_ATTRIBUTES.map((a) => <SelectItem key={a.key} value={a.key}>{a.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <label className="flex items-center gap-1 text-[10px] uppercase font-semibold text-muted-foreground">
                        <Checkbox checked={!!pf.trained} onCheckedChange={(v) => set("proficiencies", draft.proficiencies.map((x, i) => i === idx ? { ...x, trained: !!v } : x))} />
                        Treinado
                      </label>
                      <Input type="number" className="h-8 w-14 text-center tabular-nums" value={pf.bonus ?? 0}
                        onChange={(e) => set("proficiencies", draft.proficiencies.map((x, i) => i === idx ? { ...x, bonus: parseInt(e.target.value || "0", 10) } : x))} />
                      <div className="min-w-14 h-8 px-2 flex items-center justify-center rounded-md border-2 border-primary/60 bg-primary/10 text-primary text-sm font-display font-bold tabular-nums">
                        {formatMod(total)}
                      </div>
                      <Button type="button" size="icon" variant="ghost" title="Rolar 1d20 + total"
                        onClick={() => rollDamage(`1d20${total >= 0 ? "+" : ""}${total}`, pf.name, "proficiency")}>
                        <Dices className="h-4 w-4 text-primary" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-destructive"
                        onClick={() => set("proficiencies", draft.proficiencies.filter((_, i) => i !== idx))}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
              <Button size="sm" variant="outline" className="rounded-full"
                onClick={() => set("proficiencies", [...draft.proficiencies, { id: newId(), name: "Nova perícia", attr: "int", trained: false, bonus: 0 }])}>
                <Plus className="h-4 w-4 mr-1.5" /> Adicionar perícia
              </Button>
            </TabsContent>

            {/* VALORES */}
            <TabsContent value="valuables" className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <NumField label="PC — Peças de cobre" value={draft.valuables.pc ?? 0} onChange={(v) => set("valuables", { ...draft.valuables, pc: v })} />
                <NumField label="PP — Peças de prata" value={draft.valuables.pp ?? 0} onChange={(v) => set("valuables", { ...draft.valuables, pp: v })} />
                <NumField label="PO — Peças de ouro" value={draft.valuables.po ?? 0} onChange={(v) => set("valuables", { ...draft.valuables, po: v })} />
              </div>
              <div>
                <Label className="text-xs">Joias</Label>
                <Textarea rows={3} value={draft.valuables.jewels ?? ""} onChange={(e) => set("valuables", { ...draft.valuables, jewels: e.target.value })} />
              </div>
              <div>
                <Label className="text-xs">Outros valores</Label>
                <Textarea rows={3} value={draft.valuables.others ?? ""} onChange={(e) => set("valuables", { ...draft.valuables, others: e.target.value })} />
              </div>
            </TabsContent>

            {/* ANOTAÇÕES */}
            <TabsContent value="notes" className="mt-4 grid gap-3 sm:grid-cols-2">
              <NoteArea label="História do personagem" value={draft.notes.history ?? ""} onChange={(v) => set("notes", { ...draft.notes, history: v })} />
              <NoteArea label="Personalidade" value={draft.notes.personality ?? ""} onChange={(v) => set("notes", { ...draft.notes, personality: v })} />
              <NoteArea label="Aliados" value={draft.notes.allies ?? ""} onChange={(v) => set("notes", { ...draft.notes, allies: v })} />
              <NoteArea label="Inimigos" value={draft.notes.enemies ?? ""} onChange={(v) => set("notes", { ...draft.notes, enemies: v })} />
              <NoteArea label="Objetivos" value={draft.notes.goals ?? ""} onChange={(v) => set("notes", { ...draft.notes, goals: v })} />
              <NoteArea label="Anotações livres" value={draft.notes.free ?? ""} onChange={(v) => set("notes", { ...draft.notes, free: v })} />
            </TabsContent>

            {/* DANO CORPORAL */}
            <TabsContent value="body" className="mt-4">
              <div className="grid gap-2 sm:grid-cols-3">
                {BODY_PARTS.map((p) => {
                  const st = draft.body[p.key as BodyKey] ?? { condition: "ok" as BodyCondition };
                  const meta = BODY_CONDITION_META[st.condition];
                  return (
                    <div key={p.key} className={`rounded-xl border p-3 ${meta.cls}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-sm font-semibold">{p.label === "Torso" ? "Tronco" : p.label}</div>
                        <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
                      </div>
                      <Select
                        value={st.condition}
                        onValueChange={(v) =>
                          set("body", { ...draft.body, [p.key]: { ...st, condition: v as BodyCondition } })
                        }
                      >
                        <SelectTrigger className="h-8 bg-background/60"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {(Object.keys(BODY_CONDITION_META) as BodyCondition[]).map((c) => (
                            <SelectItem key={c} value={c}>{BODY_CONDITION_META[c].label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        placeholder="Anotação"
                        className="mt-2 h-8 bg-background/60"
                        value={st.note ?? ""}
                        onChange={(e) => set("body", { ...draft.body, [p.key]: { ...st, note: e.target.value } })}
                      />
                    </div>
                  );
                })}
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter className="p-4 border-t bg-muted/30 gap-2">
          <Button variant="outline" onClick={() => window.print()} className="rounded-full">
            Imprimir / PDF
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

/* ================= sub components ================= */

function StatChip({ icon: Icon, tone, label, value }: { icon: typeof Heart; tone: string; label: string; value: string | number }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/70 backdrop-blur px-2.5 py-1 text-[11px] font-semibold">
      <Icon className={`h-3.5 w-3.5 ${tone}`} />
      <span className="text-muted-foreground">{label}</span>
      <span className="tabular-nums">{value}</span>
    </span>
  );
}

function ProgressBar({ pct, tone, label }: { pct: number; tone: string; label?: string }) {
  return (
    <div className="relative h-1.5 w-full bg-muted rounded-full overflow-hidden">
      <div className={`h-full transition-all ${tone}`} style={{ width: `${pct}%` }} />
      {label && <span className="absolute right-1 -top-4 text-[9px] uppercase tracking-widest text-muted-foreground font-semibold">{label}</span>}
    </div>
  );
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="h-9" />
    </div>
  );
}

function NumField({ label, value, onChange, min }: { label: string; value: number; onChange: (v: number) => void; min?: number }) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <Input
        type="number"
        value={value}
        min={min}
        onChange={(e) => onChange(parseInt(e.target.value || "0", 10))}
        className="h-9 tabular-nums"
      />
    </div>
  );
}

function NoteArea({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <Textarea rows={4} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function ConditionAdder({ onAdd }: { onAdd: (v: string) => void }) {
  const [v, setV] = useState("");
  return (
    <div className="flex items-center gap-1">
      <Input value={v} onChange={(e) => setV(e.target.value)} placeholder="ex: focado, ferido…"
        onKeyDown={(e) => { if (e.key === "Enter" && v.trim()) { onAdd(v.trim()); setV(""); } }}
        className="h-8 w-40 text-xs" />
      <Button size="sm" variant="outline" onClick={() => { if (v.trim()) { onAdd(v.trim()); setV(""); } }}>
        <Plus className="h-3 w-3" />
      </Button>
    </div>
  );
}

/* ---------- Bloco de combate reusável ---------- */
function CombatBlock({
  title, icon: Icon, attrKey, onAttrChange, block, onChange, mod, level, total,
  onRoll, onRollDamage, showRange,
}: {
  title: string;
  icon: typeof Swords;
  attrKey: AttrKey;
  onAttrChange: (a: AttrKey) => void;
  block: MeleeCombatJson | RangedCombatJson;
  onChange: (b: MeleeCombatJson | RangedCombatJson) => void;
  mod: number;
  level: number;
  total: number;
  onRoll: () => void;
  onRollDamage: () => void;
  showRange?: boolean;
}) {
  const rangedBlock = block as RangedCombatJson;
  return (
    <div className="rounded-xl border border-border/70 bg-card/60 p-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-display font-semibold">
          <Icon className="h-4 w-4 text-primary" /> {title}
        </div>
        <Button size="sm" variant="outline" onClick={onRoll} className="rounded-full">
          <Dices className="h-3.5 w-3.5 mr-1" /> Rolar 1d20 + {formatMod(total)}
        </Button>
      </div>
      <div className="grid gap-2 sm:grid-cols-5">
        <NumField label="Bônus base" value={block.base_bonus ?? 0} onChange={(v) => onChange({ ...block, base_bonus: v })} />
        <div>
          <Label className="text-xs">Atributo</Label>
          <Select value={attrKey} onValueChange={(v) => onAttrChange(v as AttrKey)}>
            <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              {RPG_ATTRIBUTES.map((a) => <SelectItem key={a.key} value={a.key}>{a.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <NumField label="Proficiência" value={block.proficiency ?? 0} onChange={(v) => onChange({ ...block, proficiency: v })} />
        <div>
          <Label className="text-xs">MOD + Nível</Label>
          <div className="h-9 rounded-md border border-border bg-muted/40 flex items-center justify-center text-sm font-semibold tabular-nums">
            {formatMod(mod)} + {level}
          </div>
        </div>
        <div>
          <Label className="text-xs">Total</Label>
          <div className="h-9 rounded-md border-2 border-primary/60 bg-primary/10 text-primary flex items-center justify-center text-base font-display font-bold tabular-nums">
            {formatMod(total)}
          </div>
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-4">
        <div className="sm:col-span-2 flex items-end gap-1">
          <div className="flex-1">
            <Label className="text-xs">Dano</Label>
            <Input value={block.damage ?? ""} placeholder="ex: 1d8+2"
              onChange={(e) => onChange({ ...block, damage: e.target.value })} />
          </div>
          <Button type="button" variant="outline" size="icon" title="Rolar dano" onClick={onRollDamage}>
            <Dices className="h-4 w-4 text-primary" />
          </Button>
        </div>
        <Field label="Crítico" value={block.critical ?? ""} onChange={(v) => onChange({ ...block, critical: v })} placeholder="ex: 19-20 x2" />
        {showRange ? (
          <Field label="Alcance" value={rangedBlock.range ?? ""} onChange={(v) => onChange({ ...block, range: v } as RangedCombatJson)} placeholder="curto/médio/longo" />
        ) : (
          <div />
        )}
      </div>
      <div>
        <Label className="text-xs">Observações</Label>
        <Textarea rows={2} value={block.notes ?? ""} onChange={(e) => onChange({ ...block, notes: e.target.value })} />
      </div>
    </div>
  );
}

/* ---------- Fórmula ATRIB + MOD + BÔNUS = TOTAL ---------- */
type FormulaPart = {
  k: string;
  v: number;
  editable?: boolean;
  onChange?: (v: number) => void;
};

function DerivedFormula({
  label, parts, total, action,
}: {
  label: string;
  parts: FormulaPart[];
  total: number;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-card/70 p-3">
      <div className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground mb-2">{label}</div>
      <div className="flex items-center gap-1 flex-wrap">
        {parts.map((p, i) => (
          <div key={p.k} className="flex items-center gap-1">
            {i > 0 && <span className="text-muted-foreground text-sm">+</span>}
            <div className="flex flex-col items-center">
              {p.editable ? (
                <input
                  type="number"
                  value={p.v}
                  onChange={(e) => p.onChange?.(parseInt(e.target.value || "0", 10))}
                  className="w-12 h-8 text-center rounded-md border border-input bg-background text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              ) : (
                <div className="w-12 h-8 flex items-center justify-center rounded-md border border-border bg-muted/40 text-sm font-semibold tabular-nums">
                  {p.v}
                </div>
              )}
              <div className="text-[9px] uppercase tracking-wider text-muted-foreground mt-0.5">{p.k}</div>
            </div>
          </div>
        ))}
        <span className="text-muted-foreground text-sm mx-1">=</span>
        <div className="flex flex-col items-center">
          <div className="min-w-14 h-9 px-2 flex items-center justify-center rounded-md border-2 border-primary/60 bg-primary/10 text-primary text-base font-display font-bold tabular-nums">
            {formatMod(total)}
          </div>
          <div className="text-[9px] uppercase tracking-wider text-muted-foreground mt-0.5">total</div>
        </div>
      </div>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-2 text-[11px] text-primary hover:underline"
        >
          → {action.label}
        </button>
      )}
    </div>
  );
}

function ArmorClassCard({
  mod, bonus, onBonusChange, total,
}: {
  mod: number;
  bonus: number;
  onBonusChange: (v: number) => void;
  total: number;
}) {
  return (
    <div className="relative rounded-xl border-2 border-primary/40 bg-gradient-to-br from-primary/15 via-card to-card p-3 overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full bg-primary/20 blur-2xl" />
      <div className="relative">
        <div className="text-[10px] uppercase tracking-widest font-semibold text-primary mb-2 flex items-center gap-1">
          <Shield className="h-3 w-3" /> Classe de Armadura
        </div>
        <div className="flex items-center gap-1 flex-wrap">
          <div className="flex flex-col items-center">
            <div className="w-12 h-8 flex items-center justify-center rounded-md border border-border bg-muted/40 text-sm font-semibold tabular-nums">10</div>
            <div className="text-[9px] uppercase text-muted-foreground mt-0.5">Base</div>
          </div>
          <span className="text-muted-foreground">+</span>
          <div className="flex flex-col items-center">
            <div className="w-12 h-8 flex items-center justify-center rounded-md border-2 border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-sm font-bold tabular-nums">{formatMod(mod)}</div>
            <div className="text-[9px] uppercase text-muted-foreground mt-0.5">MOD.DES</div>
          </div>
          <span className="text-muted-foreground">+</span>
          <div className="flex flex-col items-center">
            <input type="number" value={bonus} onChange={(e) => onBonusChange(parseInt(e.target.value || "0", 10))}
              className="w-12 h-8 text-center rounded-md border border-input bg-background text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/40" />
            <div className="text-[9px] uppercase text-muted-foreground mt-0.5">Bônus</div>
          </div>
          <span className="text-muted-foreground">=</span>
          <div className="relative flex flex-col items-center ml-1">
            <div className="relative h-14 w-12 flex items-center justify-center">
              <Shield className="absolute inset-0 h-full w-full text-primary" strokeWidth={1.5} />
              <span className="relative font-display text-lg font-bold text-primary tabular-nums">{total}</span>
            </div>
            <div className="text-[9px] uppercase tracking-wider text-primary font-semibold">CA</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RowList<T extends { id: string }>({
  items, onChange, newItem, render, emptyLabel, addLabel,
}: {
  items: T[];
  onChange: (v: T[]) => void;
  newItem: () => T;
  render: (item: T, update: (next: T) => void, del: () => void) => React.ReactNode;
  emptyLabel: string;
  addLabel: string;
}) {
  return (
    <div className="space-y-2">
      {items.length === 0 && (
        <div className="text-sm text-muted-foreground text-center py-4 border border-dashed rounded-lg">{emptyLabel}</div>
      )}
      {items.map((it, idx) => (
        <div key={it.id} className="border rounded-lg p-3 bg-card/60">
          {render(
            it,
            (next) => onChange(items.map((x, i) => (i === idx ? next : x))),
            () => onChange(items.filter((_, i) => i !== idx)),
          )}
        </div>
      ))}
      <Button size="sm" variant="outline" onClick={() => onChange([...items, newItem()])} className="rounded-full">
        <Plus className="h-4 w-4 mr-1.5" /> {addLabel}
      </Button>
    </div>
  );
}
