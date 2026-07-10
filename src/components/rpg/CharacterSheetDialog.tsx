import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Save, Plus, Trash2, User, Heart, Shield, Zap, Sparkles, Swords, Package, Backpack,
  BookOpen, ScrollText, HeartPulse, Dices,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  type AttrKey, type AttributesJson, type CombatJson, type Weapon, type Equipment, type InvItem, type Skill,
  type NotesJson, type BodyDamageJson, type BodyCondition, type BodyKey,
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
  hp_current: number;
  hp_max: number;
  energy: number;
  defense: number;
  initiative: number;
  movement: number;
  luck: number;
  xp: number;
  attributes: AttributesJson;
  combat: CombatJson;
  weapons: Weapon[];
  equipment: Equipment[];
  items: InvItem[];
  skills: Skill[];
  notes: NotesJson;
  body: BodyDamageJson;
};

function toDraft(s: CharacterSheet | null): Draft {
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
    hp_current: s?.hp_current ?? 10,
    hp_max: s?.hp_max ?? 10,
    energy: s?.energy ?? 0,
    defense: s?.defense ?? 0,
    initiative: s?.initiative ?? 0,
    movement: s?.movement ?? 6,
    luck: s?.luck ?? 0,
    xp: s?.xp ?? 0,
    attributes: (s?.attributes_json as AttributesJson) ?? {},
    combat: (s?.combat_json as CombatJson) ?? {},
    weapons: (s?.weapons_json as Weapon[]) ?? [],
    equipment: (s?.equipment_json as Equipment[]) ?? [],
    items: (s?.items_json as InvItem[]) ?? [],
    skills: (s?.skills_json as Skill[]) ?? [],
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

  // ⚡ Núcleo do sistema: modificadores dos atributos + stats derivados
  // recalculam a ficha inteira sempre que você mexer em Força, Destreza, etc.
  const derived = useMemo(
    () => computeDerived(draft.attributes, draft.level, draft.combat),
    [draft.attributes, draft.level, draft.combat],
  );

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
        weapons_json: draft.weapons,
        equipment_json: draft.equipment,
        items_json: draft.items,
        skills_json: draft.skills,
        notes_json: draft.notes,
        body_damage_json: draft.body,
      });
      toast.success("Ficha salva.");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function rollDamage(formula: string, label?: string) {
    try {
      const bd = parseAndRoll(formula);
      await record(bd, "public", { characterSheetId: sheet?.id, note: label });
      toast.success(`🎲 ${label ?? formula}: ${bd.total}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Fórmula inválida");
    }
  }

  if (!sheet) return null;

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-hidden flex flex-col p-0">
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
                  {draft.class_name || "Sem classe"} · Nível {draft.level}
                  {draft.player_name && ` · 🎭 ${draft.player_name}`}
                </DialogDescription>
                <div className="mt-2 flex flex-wrap gap-2">
                  <StatChip icon={Heart} tone="text-destructive" label="Vida" value={`${draft.hp_current}/${draft.hp_max}`} />
                  <StatChip icon={Shield} tone="text-sky-500" label="CA" value={derived.armorClass} />
                  <StatChip icon={Zap} tone="text-amber-500" label="Energia" value={draft.energy} />
                  <StatChip icon={Sparkles} tone="text-primary" label="XP" value={draft.xp} />
                  <StatChip icon={Sparkles} tone="text-emerald-500" label="Inic." value={formatMod(derived.initiative)} />
                </div>
                <div className="mt-2 h-1.5 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${hpPct > 60 ? "bg-emerald-500" : hpPct > 25 ? "bg-amber-500" : "bg-destructive"}`}
                    style={{ width: `${hpPct}%` }}
                  />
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
              <TabsTrigger value="weapons"><Swords className="h-3.5 w-3.5 mr-1" /> Armas</TabsTrigger>
              <TabsTrigger value="equipment"><Backpack className="h-3.5 w-3.5 mr-1" /> Equipamentos</TabsTrigger>
              <TabsTrigger value="items"><Package className="h-3.5 w-3.5 mr-1" /> Itens</TabsTrigger>
              <TabsTrigger value="skills"><BookOpen className="h-3.5 w-3.5 mr-1" /> Habilidades</TabsTrigger>
              <TabsTrigger value="notes"><ScrollText className="h-3.5 w-3.5 mr-1" /> Anotações</TabsTrigger>
              <TabsTrigger value="body"><HeartPulse className="h-3.5 w-3.5 mr-1" /> Dano corporal</TabsTrigger>
            </TabsList>

            {/* IDENTIDADE */}
            <TabsContent value="identity" className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nome do personagem" value={draft.character_name} onChange={(v) => set("character_name", v)} />
                <Field label="Nome do jogador" value={draft.player_name} onChange={(v) => set("player_name", v)} />
                <div>
                  <Label className="text-xs">Classe</Label>
                  <Select value={draft.class_name || "__none__"} onValueChange={(v) => set("class_name", v === "__none__" ? "" : v)}>
                    <SelectTrigger className="h-9"><SelectValue placeholder="Selecionar classe" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Sem classe</SelectItem>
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
                <Textarea rows={3} value={draft.description} onChange={(e) => set("description", e.target.value)} />
              </div>
            </TabsContent>

            {/* STATUS */}
            <TabsContent value="status" className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <NumField label="Vida atual (HP)" value={draft.hp_current} onChange={(v) => set("hp_current", v)} />
                <NumField label="Vida máxima" value={draft.hp_max} onChange={(v) => set("hp_max", v)} min={1} />
                <NumField label="Energia" value={draft.energy} onChange={(v) => set("energy", v)} />
                <NumField label="Deslocamento" value={draft.movement} onChange={(v) => set("movement", v)} />
                <NumField label="Sorte" value={draft.luck} onChange={(v) => set("luck", v)} />
                <NumField label="XP" value={draft.xp} onChange={(v) => set("xp", v)} />
                <NumField label="Nível" value={draft.level} onChange={(v) => set("level", v)} min={1} />
              </div>

              {/* Derivados calculados a partir dos atributos */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Derivados (auto)
                  </h4>
                  <span className="text-[10px] text-muted-foreground">
                    Muda quando você altera atributos, nível ou bônus.
                  </span>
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
                  <DerivedFormula
                    label="Iniciativa"
                    parts={[
                      { k: "MOD.DES", v: attrMod(draft.attributes.des) },
                      { k: "Nível", v: draft.level },
                      { k: "Bônus", v: draft.combat.initiative_bonus ?? 0, editable: true, onChange: (v) => set("combat", { ...draft.combat, initiative_bonus: v }) },
                    ]}
                    total={derived.initiative}
                  />
                  <DerivedFormula
                    label="Percepção"
                    parts={[
                      { k: "MOD.SAB", v: attrMod(draft.attributes.sab) },
                      { k: "Nível", v: draft.level },
                      { k: "Bônus", v: draft.combat.perception_bonus ?? 0, editable: true, onChange: (v) => set("combat", { ...draft.combat, perception_bonus: v }) },
                    ]}
                    total={derived.perception}
                  />
                  <DerivedFormula
                    label="Resistência física"
                    parts={[
                      { k: "MOD.CON", v: attrMod(draft.attributes.con) },
                      { k: "Nível", v: draft.level },
                      { k: "Bônus", v: draft.combat.res_physical_bonus ?? 0, editable: true, onChange: (v) => set("combat", { ...draft.combat, res_physical_bonus: v }) },
                    ]}
                    total={derived.resPhysical}
                  />
                  <DerivedFormula
                    label="Resistência mágica"
                    parts={[
                      { k: "MOD.SAB", v: attrMod(draft.attributes.sab) },
                      { k: "Nível", v: draft.level },
                      { k: "Bônus", v: draft.combat.res_magical_bonus ?? 0, editable: true, onChange: (v) => set("combat", { ...draft.combat, res_magical_bonus: v }) },
                    ]}
                    total={derived.resMagical}
                  />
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
                Ajuste o valor do atributo — o <strong>modificador</strong> e todos os stats derivados
                (CA, iniciativa, ataques, resistências) recalculam automaticamente.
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
              <div className="grid gap-3 sm:grid-cols-2">
                <AttackFormula
                  label="Ataque corpo a corpo"
                  attrLabel="FOR"
                  attrValue={draft.attributes.for ?? 10}
                  mod={attrMod(draft.attributes.for)}
                  level={draft.level}
                  bonus={draft.combat.melee_bonus ?? draft.combat.melee ?? 0}
                  onBonusChange={(v) => set("combat", { ...draft.combat, melee_bonus: v })}
                  total={derived.meleeAttack}
                  onRoll={() => rollDamage(`1d20${derived.meleeAttack >= 0 ? "+" : ""}${derived.meleeAttack}`, "Ataque corpo a corpo")}
                />
                <AttackFormula
                  label="Ataque à distância"
                  attrLabel="DES"
                  attrValue={draft.attributes.des ?? 10}
                  mod={attrMod(draft.attributes.des)}
                  level={draft.level}
                  bonus={draft.combat.ranged_bonus ?? draft.combat.ranged ?? 0}
                  onBonusChange={(v) => set("combat", { ...draft.combat, ranged_bonus: v })}
                  total={derived.rangedAttack}
                  onRoll={() => rollDamage(`1d20${derived.rangedAttack >= 0 ? "+" : ""}${derived.rangedAttack}`, "Ataque à distância")}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Dano bônus" value={draft.combat.bonus_damage ?? ""} onChange={(v) => set("combat", { ...draft.combat, bonus_damage: v })} placeholder="ex: +2 ou 1d4" />
                <Field label="Crítico" value={draft.combat.critical ?? ""} onChange={(v) => set("combat", { ...draft.combat, critical: v })} placeholder="ex: 19-20 x2" />
                <div className="sm:col-span-2">
                  <Label className="text-xs">Armas equipadas</Label>
                  <Textarea rows={2} value={draft.combat.equipped ?? ""} onChange={(e) => set("combat", { ...draft.combat, equipped: e.target.value })} />
                </div>
              </div>
            </TabsContent>

            {/* ARMAS */}
            <TabsContent value="weapons" className="mt-4">
              <RowList
                items={draft.weapons}
                onChange={(v) => set("weapons", v)}
                emptyLabel="Nenhuma arma cadastrada."
                addLabel="Adicionar arma"
                newItem={() => ({ id: newId(), name: "" }) as Weapon}
                render={(w, upd, del) => (
                  <div className="grid gap-2 sm:grid-cols-6">
                    <Input className="sm:col-span-2" placeholder="Nome" value={w.name} onChange={(e) => upd({ ...w, name: e.target.value })} />
                    <Input placeholder="Tipo" value={w.type ?? ""} onChange={(e) => upd({ ...w, type: e.target.value })} />
                    <div className="flex items-center gap-1">
                      <Input placeholder="Dano (1d6+1)" value={w.damage ?? ""} onChange={(e) => upd({ ...w, damage: e.target.value })} />
                      {w.damage && (
                        <Button type="button" size="icon" variant="ghost" title="Rolar" onClick={() => rollDamage(w.damage!, w.name)}>
                          <Dices className="h-4 w-4 text-primary" />
                        </Button>
                      )}
                    </div>
                    <Input placeholder="Alcance" value={w.range ?? ""} onChange={(e) => upd({ ...w, range: e.target.value })} />
                    <Input placeholder="Bônus" value={w.bonus ?? ""} onChange={(e) => upd({ ...w, bonus: e.target.value })} />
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

            {/* ITENS */}
            <TabsContent value="items" className="mt-4">
              <RowList
                items={draft.items}
                onChange={(v) => set("items", v)}
                emptyLabel="Nenhum item cadastrado."
                addLabel="Adicionar item"
                newItem={() => ({ id: newId(), name: "", quantity: 1 }) as InvItem}
                render={(it, upd, del) => (
                  <div className="grid gap-2 sm:grid-cols-6">
                    <Input className="sm:col-span-3" placeholder="Nome" value={it.name} onChange={(e) => upd({ ...it, name: e.target.value })} />
                    <Input type="number" placeholder="Qtd" value={it.quantity ?? 1} onChange={(e) => upd({ ...it, quantity: parseInt(e.target.value || "0", 10) })} />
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
                newItem={() => ({ id: newId(), name: "", usage: "ativa" }) as Skill}
                render={(sk, upd, del) => (
                  <div className="grid gap-2 sm:grid-cols-6">
                    <Input className="sm:col-span-2" placeholder="Nome" value={sk.name} onChange={(e) => upd({ ...sk, name: e.target.value })} />
                    <Input placeholder="Tipo" value={sk.type ?? ""} onChange={(e) => upd({ ...sk, type: e.target.value })} />
                    <Input placeholder="Custo" value={sk.cost ?? ""} onChange={(e) => upd({ ...sk, cost: e.target.value })} />
                    <Select value={sk.usage ?? "ativa"} onValueChange={(v) => upd({ ...sk, usage: v as Skill["usage"] })}>
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="passiva">Passiva</SelectItem>
                        <SelectItem value="ativa">Ativa</SelectItem>
                        <SelectItem value="diaria">Diária</SelectItem>
                        <SelectItem value="especial">Especial</SelectItem>
                      </SelectContent>
                    </Select>
                    <Textarea rows={1} className="sm:col-span-5" placeholder="Descrição" value={sk.description ?? ""} onChange={(e) => upd({ ...sk, description: e.target.value })} />
                    <Button variant="ghost" size="icon" onClick={del} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                )}
              />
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
                        <div className="text-sm font-semibold">{p.label}</div>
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
                  {p.v >= 0 ? p.v : p.v}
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

function AttackFormula({
  label, attrLabel, attrValue, mod, level, bonus, onBonusChange, total, onRoll,
}: {
  label: string;
  attrLabel: string;
  attrValue: number;
  mod: number;
  level: number;
  bonus: number;
  onBonusChange: (v: number) => void;
  total: number;
  onRoll: () => void;
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-card/70 p-3">
      <div className="flex items-center justify-between mb-2">
        <div className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground">{label}</div>
        <button
          type="button"
          onClick={onRoll}
          className="text-[10px] font-semibold text-primary hover:underline inline-flex items-center gap-1"
          title="Rolar 1d20 + total"
        >
          <Dices className="h-3 w-3" /> Rolar
        </button>
      </div>
      <div className="flex items-center gap-1 flex-wrap">
        <FormulaBox label={attrLabel} value={attrValue} readonly />
        <span className="text-muted-foreground">+</span>
        <FormulaBox label="MOD" value={mod} readonly highlight />
        <span className="text-muted-foreground">+</span>
        <FormulaBox label="Nível" value={level} readonly />
        <span className="text-muted-foreground">+</span>
        <FormulaBox label="Bônus" value={bonus} onChange={onBonusChange} />
        <span className="text-muted-foreground">=</span>
        <FormulaBox label="Total" value={total} readonly primary />
      </div>
    </div>
  );
}

function FormulaBox({
  label, value, onChange, readonly, highlight, primary,
}: {
  label: string;
  value: number;
  onChange?: (v: number) => void;
  readonly?: boolean;
  highlight?: boolean;
  primary?: boolean;
}) {
  const cls = primary
    ? "border-primary/60 bg-primary/10 text-primary font-display font-bold"
    : highlight
    ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold"
    : readonly
    ? "border-border bg-muted/40"
    : "border-input bg-background";
  return (
    <div className="flex flex-col items-center">
      {readonly ? (
        <div className={`min-w-12 h-9 px-2 flex items-center justify-center rounded-md border-2 text-sm tabular-nums ${cls}`}>
          {value >= 0 || label === "Total" ? (label === "Total" ? formatMod(value) : value) : value}
        </div>
      ) : (
        <input
          type="number"
          value={value}
          onChange={(e) => onChange?.(parseInt(e.target.value || "0", 10))}
          className={`w-14 h-9 text-center rounded-md border-2 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/40 ${cls}`}
        />
      )}
      <div className="text-[9px] uppercase tracking-wider text-muted-foreground mt-0.5">{label}</div>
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
          <FormulaBox label="Base" value={10} readonly />
          <span className="text-muted-foreground">+</span>
          <FormulaBox label="MOD.DES" value={mod} readonly highlight />
          <span className="text-muted-foreground">+</span>
          <FormulaBox label="Bônus" value={bonus} onChange={onBonusChange} />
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
