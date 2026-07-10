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
            <TabsContent value="status" className="mt-4 grid gap-3 sm:grid-cols-3">
              <NumField label="Vida atual (HP)" value={draft.hp_current} onChange={(v) => set("hp_current", v)} />
              <NumField label="Vida máxima" value={draft.hp_max} onChange={(v) => set("hp_max", v)} min={1} />
              <NumField label="Energia" value={draft.energy} onChange={(v) => set("energy", v)} />
              <NumField label="Defesa" value={draft.defense} onChange={(v) => set("defense", v)} />
              <NumField label="Iniciativa" value={draft.initiative} onChange={(v) => set("initiative", v)} />
              <NumField label="Deslocamento" value={draft.movement} onChange={(v) => set("movement", v)} />
              <NumField label="Sorte" value={draft.luck} onChange={(v) => set("luck", v)} />
              <NumField label="XP" value={draft.xp} onChange={(v) => set("xp", v)} />
              <NumField label="Nível" value={draft.level} onChange={(v) => set("level", v)} min={1} />
            </TabsContent>

            {/* ATRIBUTOS */}
            <TabsContent value="attrs" className="mt-4">
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                {RPG_ATTRIBUTES.map(({ key, label }) => {
                  const val = draft.attributes[key as AttrKey] ?? 10;
                  const mod = Math.floor((val - 10) / 2);
                  return (
                    <div key={key} className="rounded-xl border border-border/70 bg-card/80 p-3 text-center">
                      <div className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">{label}</div>
                      <input
                        type="number"
                        value={val}
                        onChange={(e) => set("attributes", { ...draft.attributes, [key]: parseInt(e.target.value || "0", 10) })}
                        className="w-full mt-1 text-center bg-transparent text-2xl font-display font-bold tabular-nums focus:outline-none"
                      />
                      <div className="mt-1 inline-flex items-center rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                        Mod {mod >= 0 ? `+${mod}` : mod}
                      </div>
                    </div>
                  );
                })}
              </div>
            </TabsContent>

            {/* COMBATE */}
            <TabsContent value="combat" className="mt-4 grid gap-3 sm:grid-cols-2">
              <NumField label="Ataque corpo a corpo" value={draft.combat.melee ?? 0} onChange={(v) => set("combat", { ...draft.combat, melee: v })} />
              <NumField label="Ataque à distância" value={draft.combat.ranged ?? 0} onChange={(v) => set("combat", { ...draft.combat, ranged: v })} />
              <NumField label="Defesa" value={draft.combat.defense ?? 0} onChange={(v) => set("combat", { ...draft.combat, defense: v })} />
              <NumField label="Esquiva" value={draft.combat.dodge ?? 0} onChange={(v) => set("combat", { ...draft.combat, dodge: v })} />
              <Field label="Dano bônus" value={draft.combat.bonus_damage ?? ""} onChange={(v) => set("combat", { ...draft.combat, bonus_damage: v })} placeholder="ex: +2 ou 1d4" />
              <Field label="Crítico" value={draft.combat.critical ?? ""} onChange={(v) => set("combat", { ...draft.combat, critical: v })} placeholder="ex: 19-20 x2" />
              <div className="sm:col-span-2">
                <Label className="text-xs">Armas equipadas</Label>
                <Textarea rows={2} value={draft.combat.equipped ?? ""} onChange={(e) => set("combat", { ...draft.combat, equipped: e.target.value })} />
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
