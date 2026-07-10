/**
 * PaperSheet — réplica fiel da ficha física do RPG ZFORCE, 100% editável.
 * Recebe o mesmo Draft usado pelo CharacterSheetDialog.
 * Estética "papel" (cream/preto), 4 páginas em rolagem.
 */
import React from "react";
import { Dices, Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  RPG_ATTRIBUTES, attrMod, formatMod, newId,
  type AttrKey, type AttributesJson, type CombatJson, type Weapon, type InvItem,
  type Notebook, type ValuablesJson, type BodyDamageJson, type BodyKey, type BodyCondition,
  BODY_CONDITION_META,
} from "@/lib/rpg";

/* ---------- tipos compartilhados com o dialog ---------- */
export type PaperDraft = {
  character_name: string;
  player_name: string;
  level: number;
  origin: string;
  archetype: string;
  description: string;
  short_description: string;
  hp_current: number;
  hp_max: number;
  hp_temporary: number;
  energy: number;
  energy_max: number;
  movement: number;
  luck: number;
  xp: number;
  xp_to_next_level: number;
  attributes: AttributesJson;
  combat: CombatJson & PaperExtras;
  weapons: Weapon[];
  items: InvItem[];
  notebooks: Notebook[];
  valuables: ValuablesJson;
  body: BodyDamageJson;
};

/** Campos extras da ficha física, guardados dentro de combat_json (jsonb livre). */
export type PaperExtras = {
  race?: string;
  tendency?: string;
  weight_height?: string;
  personality?: string;
  characteristics?: string; // bloco "CARACTERISTICAS"
  va_poder?: number;
  va_init?: number;
  va_melee?: number;
  va_ranged?: number;
  ac_armor?: number;
  ac_shield?: number;
  ac_items?: number;
  ac_var?: number;
  pi?: number; // Pontos de Imagyra circle
  pp?: number; // Pontos de Poder circle
  hp_dice?: string;
  hp_regen?: string;
  active_arma_principal?: string;
  active_arma_secundaria?: string;
  active_escudo?: string;
  active_armadura?: string;
  active_item_magico?: string;
};

interface Props {
  draft: PaperDraft;
  set: <K extends keyof PaperDraft>(k: K, v: PaperDraft[K]) => void;
  onRoll: (formula: string, label?: string, type?: string) => void;
  canEdit: boolean;
}

/* ============================================================ */

export function PaperSheet({ draft, set, onRoll, canEdit }: Props) {
  const extras = draft.combat as PaperExtras;
  const setExtra = <K extends keyof PaperExtras>(k: K, v: PaperExtras[K]) =>
    set("combat", { ...draft.combat, [k]: v });

  // Modificadores rápidos
  const mod = (k: AttrKey) => attrMod(draft.attributes[k]);
  const lv = Math.max(1, draft.level || 1);

  // Fórmulas
  const iniciativa = mod("des") + (extras.va_init ?? 0);
  const percepcao = mod("sab") + lv;
  const resFisica = mod("con") + lv;
  const resMagica = mod("int") + lv;
  const pontosImagyra = mod("cri") + lv;
  const pontosPoder = mod("cri") + lv + (extras.va_poder ?? 0);
  const corpoTotal = mod("for") + lv + (extras.va_melee ?? 0);
  const distanciaTotal = mod("des") + lv + (extras.va_ranged ?? 0);
  const ca =
    10 + mod("des") + (extras.ac_armor ?? 0) + (extras.ac_shield ?? 0) +
    (extras.ac_items ?? 0) + (extras.ac_var ?? 0);

  // 7 escudos verticais (mesma ordem da ficha)
  const SHIELDS: { key: AttrKey; label: string }[] = [
    { key: "for", label: "FORÇA" },
    { key: "des", label: "DESTREZA" },
    { key: "con", label: "CONSTITUIÇÃO" },
    { key: "int", label: "INTELIGÊNCIA" },
    { key: "sab", label: "SABEDORIA" },
    { key: "car", label: "CARISMA" },
    { key: "cri", label: "IMAGYRA" },
  ];

  // Garante 6 círculos (habilidades)
  const notebooks = draft.notebooks.length >= 6
    ? draft.notebooks
    : [
        ...draft.notebooks,
        ...Array.from({ length: 6 - draft.notebooks.length }, (_, i) => ({
          id: newId(),
          name: `Círculo ${draft.notebooks.length + i + 1}`,
        })),
      ];

  // Divide itens em "mágicos" (categoria contém "mágic") e "comuns"
  const magicItems = draft.items.filter((it) => (it.category ?? "").toLowerCase().includes("mág"));
  const commonItems = draft.items.filter((it) => !(it.category ?? "").toLowerCase().includes("mág"));

  return (
    <div className="paper-sheet space-y-6" data-can-edit={canEdit}>
      {/* ================= PÁGINA 1 ================= */}
      <PaperPage number={1} title="Identificação · Atributos · Derivados">
        {/* Topo: nome + bloco identidade */}
        <div className="grid gap-3 md:grid-cols-[minmax(200px,1fr)_2fr] items-start">
          <PaperTag>
            <div className="text-[9px] uppercase tracking-widest text-center pt-1 opacity-70">Nome do personagem</div>
            <PaperInput value={draft.character_name} onChange={(v) => set("character_name", v)} big />
          </PaperTag>
          <PaperBox>
            <div className="grid grid-cols-3 gap-x-3 gap-y-2 p-3">
              <PaperCell label="Raça" value={extras.race ?? ""} onChange={(v) => setExtra("race", v)} />
              <PaperCell label="Tendência" value={extras.tendency ?? ""} onChange={(v) => setExtra("tendency", v)} />
              <PaperCell label="Nome do jogador" value={draft.player_name} onChange={(v) => set("player_name", v)} />
              <PaperCell label="Nível" value={String(draft.level)} onChange={(v) => set("level", parseInt(v || "1", 10))} type="number" />
              <PaperCell label="Peso / Altura" value={extras.weight_height ?? ""} onChange={(v) => setExtra("weight_height", v)} />
              <PaperCell label="Personalidade" value={extras.personality ?? ""} onChange={(v) => setExtra("personality", v)} />
            </div>
          </PaperBox>
        </div>

        {/* Corpo principal: coluna atributos + características/poder + derivados/CA */}
        <div className="grid gap-4 md:grid-cols-[110px_1fr_1fr] mt-4">
          {/* Coluna dos escudos */}
          <div className="flex flex-col gap-2 items-center">
            {SHIELDS.map(({ key, label }) => (
              <Shield
                key={key}
                label={label}
                value={draft.attributes[key] ?? 10}
                mod={mod(key)}
                onChange={(n) => set("attributes", { ...draft.attributes, [key]: n })}
                onRoll={() => onRoll(`1d20${formatMod(mod(key)).startsWith("-") ? formatMod(mod(key)) : "+" + mod(key)}`, `Teste de ${label}`, "attribute")}
              />
            ))}
          </div>

          {/* Meio: características + poder */}
          <div className="space-y-4">
            <div>
              <SectionTag>Características</SectionTag>
              <PaperBox className="mt-1">
                <Textarea
                  rows={7}
                  value={extras.characteristics ?? ""}
                  onChange={(e) => setExtra("characteristics", e.target.value)}
                  className="paper-textarea"
                  placeholder="Traços, marcas, hábitos, tudo que descreve o personagem…"
                />
              </PaperBox>
            </div>
          </div>

          {/* Direita: poder */}
          <div className="space-y-3">
            <div className="text-center">
              <SectionTag>Poder</SectionTag>
            </div>
            <div>
              <div className="text-center text-xs font-bold uppercase tracking-wider">Pontos de Imagyra</div>
              <FormulaRow
                parts={[
                  { label: "IMAGYRA MOD", value: mod("cri") },
                  { label: "NÍVEL", value: lv },
                ]}
                total={pontosImagyra}
              />
            </div>
            <div>
              <div className="text-center text-xs font-bold uppercase tracking-wider">Pontos de Poder</div>
              <FormulaRow
                parts={[
                  { label: "IMAGYRA MOD", value: mod("cri") },
                  { label: "NÍVEL", value: lv },
                  { label: "VA", value: extras.va_poder ?? 0, editable: true, onChange: (v) => setExtra("va_poder", v) },
                ]}
                total={pontosPoder}
              />
              <div className="text-[9px] text-center opacity-70 mt-1">VA: variável é o atributo variável do poder</div>
            </div>
            <div className="flex items-center justify-center gap-6 mt-2">
              <CircleField label="PI" value={extras.pi ?? draft.energy} onChange={(v) => { setExtra("pi", v); set("energy", v); }} />
              <CircleField label="PP" value={extras.pp ?? draft.energy_max} onChange={(v) => { setExtra("pp", v); set("energy_max", v); }} />
            </div>
          </div>
        </div>

        {/* Linha inferior: iniciativa/deslocamento/percepção/res + CA */}
        <div className="grid gap-4 md:grid-cols-[1fr_1fr] mt-4">
          <PaperBox className="p-3 space-y-3">
            <div>
              <div className="text-center text-xs font-bold uppercase tracking-wider">Iniciativa</div>
              <FormulaRow
                parts={[
                  { label: "DES", value: mod("des") },
                  { label: "VA", value: extras.va_init ?? 0, editable: true, onChange: (v) => setExtra("va_init", v) },
                ]}
                total={iniciativa}
              />
            </div>
            <div>
              <div className="text-center text-xs font-bold uppercase tracking-wider">Deslocamento</div>
              <div className="flex justify-center">
                <BoxNum value={draft.movement} onChange={(v) => set("movement", v)} label="TOTAL" />
              </div>
            </div>
            <div>
              <div className="text-center text-xs font-bold uppercase tracking-wider">Percepção</div>
              <FormulaRow
                parts={[
                  { label: "SAB", value: mod("sab") },
                  { label: "NÍVEL", value: lv },
                ]}
                total={percepcao}
              />
            </div>
            <div>
              <div className="text-center text-xs font-bold uppercase tracking-wider">Resistência Física</div>
              <FormulaRow
                parts={[
                  { label: "CONS", value: mod("con") },
                  { label: "NÍVEL", value: lv },
                ]}
                total={resFisica}
              />
            </div>
            <div>
              <div className="text-center text-xs font-bold uppercase tracking-wider">Resistência Mágica</div>
              <FormulaRow
                parts={[
                  { label: "INT", value: mod("int") },
                  { label: "NÍVEL", value: lv },
                ]}
                total={resMagica}
              />
            </div>
          </PaperBox>

          {/* CA */}
          <PaperBox className="p-3">
            <div className="text-center"><SectionTag>Classe de Armadura</SectionTag></div>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-center">
              <ShieldMini label="Base" value={10} readonly />
              <PlusSign />
              <ShieldMini label="DES" value={mod("des")} readonly />
              <PlusSign />
              <ShieldMini label="ARMADURA" value={extras.ac_armor ?? 0} onChange={(v) => setExtra("ac_armor", v)} />
              <PlusSign />
              <ShieldMini label="ESCUDO" value={extras.ac_shield ?? 0} onChange={(v) => setExtra("ac_shield", v)} />
              <PlusSign />
              <ShieldMini label="ITENS" value={extras.ac_items ?? 0} onChange={(v) => setExtra("ac_items", v)} />
              <PlusSign />
              <ShieldMini label="VARIÁVEL" value={extras.ac_var ?? 0} onChange={(v) => setExtra("ac_var", v)} />
            </div>
            <div className="flex items-end justify-center gap-6 mt-4">
              <ShieldMini label="ACC" value={ca - (extras.ac_shield ?? 0)} readonly small />
              <BigShieldCA value={ca} />
              <ShieldMini label="AAD" value={ca + (extras.ac_shield ?? 0)} readonly small />
            </div>
          </PaperBox>
        </div>
      </PaperPage>

      {/* ================= PÁGINA 2 ================= */}
      <PaperPage number={2} title="Combate · Armas · Itens">
        {/* Combate + Armas */}
        <div className="grid gap-4 md:grid-cols-2">
          <PaperBox className="p-3">
            <div className="text-center"><SectionTag>Combate</SectionTag></div>
            <div className="mt-3 border-2 border-black rounded-lg p-3 space-y-3">
              <div>
                <div className="text-center text-xs font-bold uppercase tracking-wider">Corpo a Corpo</div>
                <FormulaRow
                  parts={[
                    { label: "FOR", value: mod("for") },
                    { label: "NÍVEL", value: lv },
                    { label: "VA", value: extras.va_melee ?? 0, editable: true, onChange: (v) => setExtra("va_melee", v) },
                  ]}
                  total={corpoTotal}
                  onRoll={() => onRoll(`1d20${corpoTotal >= 0 ? "+" : ""}${corpoTotal}`, "Corpo a corpo", "attack_melee")}
                />
              </div>
              <div>
                <div className="text-center text-xs font-bold uppercase tracking-wider">Ataque à Distância</div>
                <FormulaRow
                  parts={[
                    { label: "DES", value: mod("des") },
                    { label: "NÍVEL", value: lv },
                    { label: "VA", value: extras.va_ranged ?? 0, editable: true, onChange: (v) => setExtra("va_ranged", v) },
                  ]}
                  total={distanciaTotal}
                  onRoll={() => onRoll(`1d20${distanciaTotal >= 0 ? "+" : ""}${distanciaTotal}`, "Ataque à distância", "attack_ranged")}
                />
              </div>
            </div>
          </PaperBox>

          <div className="space-y-3">
            <ArmaBox
              label="Arma Principal"
              weapon={draft.weapons[0]}
              onChange={(w) => {
                const next = [...draft.weapons];
                next[0] = w;
                set("weapons", next);
              }}
              onRoll={onRoll}
            />
            <ArmaBox
              label="Arma Secundária"
              weapon={draft.weapons[1]}
              onChange={(w) => {
                const next = [...draft.weapons];
                next[1] = w;
                set("weapons", next);
              }}
              onRoll={onRoll}
            />
          </div>
        </div>

        {/* Itens Mágicos (grid) */}
        <div className="mt-4">
          <div className="text-center"><SectionTag>Itens Mágicos</SectionTag></div>
          <PaperBox className="mt-2 p-3">
            <MagicItemsGrid
              items={magicItems}
              onChange={(next) => set("items", [...commonItems, ...next])}
              onRoll={onRoll}
            />
          </PaperBox>
        </div>

        {/* Itens (tabela) */}
        <div className="mt-4">
          <div className="text-center"><SectionTag>Itens</SectionTag></div>
          <PaperBox className="mt-2 p-3">
            <ItemsTable
              items={commonItems}
              onChange={(next) => set("items", [...next, ...magicItems])}
            />
          </PaperBox>
        </div>
      </PaperPage>

      {/* ================= PÁGINA 3 ================= */}
      <PaperPage number={3} title="Status · Equipamentos · Dano Corporal · Valores">
        {/* Status + Dano corporal */}
        <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
          <PaperBox className="p-3">
            <div className="text-center"><SectionTag>Status</SectionTag></div>
            <div className="text-center text-xs font-bold uppercase tracking-wider mt-2">Vida</div>
            <div className="text-center text-[11px] opacity-80 font-mono">
              {extras.hp_dice ?? "1d10"} + MOD.CONS + NÍVEL
            </div>
            <div className="mt-2 grid gap-1.5">
              <StatusRow label="HP" value={draft.hp_current} onChange={(v) => set("hp_current", v)} rightExtra={
                <span className="text-xs opacity-70">/ <input type="number" value={draft.hp_max}
                  onChange={(e) => set("hp_max", parseInt(e.target.value || "0", 10))}
                  className="w-14 bg-transparent border-b border-black text-center focus:outline-none" /></span>
              } />
              <StatusRow label="Temporários" value={draft.hp_temporary} onChange={(v) => set("hp_temporary", v)} />
              <StatusRow label="Bônus" value={draft.combat.hp_bonus ?? 0} onChange={(v) => set("combat", { ...draft.combat, hp_bonus: v })} />
              <StatusRow label="Regeneração" value={extras.hp_regen ?? ""} onChangeStr={(v) => setExtra("hp_regen", v)} textual />
            </div>
            <div className="mt-3">
              <Button variant="outline" size="sm" className="w-full paper-button"
                onClick={() => onRoll(`${extras.hp_dice ?? "1d10"}+${mod("con") + lv}`, "Rolar Vida", "hp")}>
                <Dices className="h-3.5 w-3.5 mr-1" /> Rolar {extras.hp_dice ?? "1d10"} + {mod("con") + lv}
              </Button>
            </div>
          </PaperBox>

          <BodySilhouette
            body={draft.body}
            onChange={(next) => set("body", next)}
          />
        </div>

        {/* Equipamentos Ativos + Itens de Valor */}
        <div className="grid gap-4 md:grid-cols-[1fr_1fr] mt-4">
          <PaperBox className="p-3">
            <div className="text-center"><SectionTag>Equipamentos Ativos</SectionTag></div>
            <div className="mt-3 space-y-3">
              <SlotField label="Arma Principal" value={extras.active_arma_principal ?? ""} onChange={(v) => setExtra("active_arma_principal", v)} />
              <SlotField label="Arma Secundária" value={extras.active_arma_secundaria ?? ""} onChange={(v) => setExtra("active_arma_secundaria", v)} />
              <SlotField label="Escudo" value={extras.active_escudo ?? ""} onChange={(v) => setExtra("active_escudo", v)} />
              <SlotField label="Armadura" value={extras.active_armadura ?? ""} onChange={(v) => setExtra("active_armadura", v)} />
              <SlotField label="Item Mágico" value={extras.active_item_magico ?? ""} onChange={(v) => setExtra("active_item_magico", v)} />
            </div>
          </PaperBox>

          <PaperBox className="p-3">
            <div className="text-center"><SectionTag>Itens de Valor</SectionTag></div>
            <div className="mt-3 space-y-2 font-mono text-sm">
              <ValRow label="PO" value={String(draft.valuables.po ?? 0)} onChange={(v) => set("valuables", { ...draft.valuables, po: parseInt(v || "0", 10) })} />
              <ValRow label="PP" value={String(draft.valuables.pp ?? 0)} onChange={(v) => set("valuables", { ...draft.valuables, pp: parseInt(v || "0", 10) })} />
              <ValRow label="PC" value={String(draft.valuables.pc ?? 0)} onChange={(v) => set("valuables", { ...draft.valuables, pc: parseInt(v || "0", 10) })} />
              <div>
                <div className="text-xs font-bold">JOIAS</div>
                <Textarea rows={2} value={draft.valuables.jewels ?? ""}
                  onChange={(e) => set("valuables", { ...draft.valuables, jewels: e.target.value })}
                  className="paper-textarea" />
              </div>
              <div>
                <div className="text-xs font-bold">OUTROS</div>
                <Textarea rows={3} value={draft.valuables.others ?? ""}
                  onChange={(e) => set("valuables", { ...draft.valuables, others: e.target.value })}
                  className="paper-textarea" />
              </div>
            </div>
          </PaperBox>
        </div>
      </PaperPage>

      {/* ================= PÁGINA 4 ================= */}
      <PaperPage number={4} title="Círculos de Habilidade">
        <div className="grid gap-4 md:grid-cols-2">
          {notebooks.slice(0, 6).map((nb, i) => (
            <CircleCard
              key={nb.id}
              index={i + 1}
              notebook={nb}
              onChange={(next) => {
                const arr = [...notebooks];
                arr[i] = next;
                set("notebooks", arr);
              }}
            />
          ))}
        </div>
      </PaperPage>
    </div>
  );
}

/* ================== BUILDING BLOCKS ================== */

function PaperPage({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <section className="paper-page relative">
      <span data-corner="tl" className="paper-corner-tl" />
      <span data-corner="tr" className="paper-corner-tr" />
      <span data-corner="bl" className="paper-corner-bl" />
      <span data-corner="br" className="paper-corner-br" />
      <div className="flex items-baseline justify-between mb-1">
        <span className="text-[10px] uppercase tracking-[0.35em] font-bold opacity-70" style={{ fontFamily: "'Cinzel', serif", color: "var(--wine-deep)" }}>
          Fólio {number} · IV
        </span>
        <h3 className="display font-bold uppercase tracking-[0.16em] text-[13px]" style={{ fontFamily: "'Cinzel', serif" }}>
          {title}
        </h3>
      </div>
      <div className="paper-divider" />
      {children}
    </section>
  );
}

function PaperBox({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`paper-frame ${className}`}>
      <span data-corner="tl" />
      <span data-corner="tr" />
      <span data-corner="bl" />
      <span data-corner="br" />
      {children}
    </div>
  );
}

function PaperTag({ children }: { children: React.ReactNode }) {
  return (
    <div className="paper-section-title" style={{ display: "inline-flex" }}>
      {children}
    </div>
  );
}

function SectionTag({ children }: { children: React.ReactNode }) {
  return <span className="paper-section-title">{children}</span>;
}

function PaperInput({ value, onChange, big }: { value: string; onChange: (v: string) => void; big?: boolean }) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full bg-transparent focus:outline-none border-b border-black/30 py-1 ${big ? "text-lg font-display font-bold text-center" : "text-sm text-center"}`}
    />
  );
}

function PaperCell({
  label, value, onChange, type,
}: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <div className="min-w-0">
      <input
        type={type ?? "text"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-transparent border-b-2 border-black focus:outline-none text-sm py-0.5 text-center"
      />
      <div className="text-[10px] uppercase tracking-widest text-center font-bold mt-0.5">{label}</div>
    </div>
  );
}

function Shield({
  label, value, mod, onChange, onRoll,
}: { label: string; value: number; mod: number; onChange: (v: number) => void; onRoll: () => void }) {
  return (
    <button
      type="button"
      onClick={onRoll}
      title={`Rolar 1d20 ${formatMod(mod)}`}
      className="group relative w-full max-w-[110px] hover:brightness-95"
    >
      <svg viewBox="0 0 100 120" className="w-full h-auto drop-shadow-[3px_4px_0_rgba(60,30,10,0.35)]">
        <defs>
          <linearGradient id="shieldFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#faedc4" />
            <stop offset="55%" stopColor="#f2dda0" />
            <stop offset="100%" stopColor="#e2c37a" />
          </linearGradient>
          <linearGradient id="shieldRim" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d4b063" />
            <stop offset="100%" stopColor="#7a5320" />
          </linearGradient>
        </defs>
        <path
          d="M50 4 L92 18 L92 62 Q92 96 50 116 Q8 96 8 62 L8 18 Z"
          fill="url(#shieldFill)"
          stroke="url(#shieldRim)"
          strokeWidth="2.5"
        />
        <path
          d="M50 10 L86 22 L86 62 Q86 92 50 108 Q14 92 14 62 L14 22 Z"
          fill="none"
          stroke="#7a1a20"
          strokeOpacity="0.55"
          strokeWidth="0.8"
          strokeDasharray="2 2"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pt-1">
        <div className="text-[8px] font-bold uppercase tracking-[0.18em]" style={{ fontFamily: "'Cinzel', serif", color: "var(--wine-deep)" }}>{label}</div>
        <input
          value={value}
          type="number"
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => onChange(parseInt(e.target.value || "0", 10))}
          className="w-14 text-center bg-transparent text-3xl font-bold tabular-nums pointer-events-auto focus:outline-none"
          style={{ fontFamily: "'Cinzel', serif", color: "var(--ink)" }}
        />
        <div className="text-[8px] font-bold uppercase tracking-[0.18em]" style={{ fontFamily: "'Cinzel', serif", color: "var(--wine-deep)" }}>MOD</div>
        <div className="text-base font-bold tabular-nums" style={{ fontFamily: "'Cinzel', serif" }}>{formatMod(mod)}</div>
      </div>
    </button>
  );
}

function FormulaRow({
  parts, total, onRoll,
}: {
  parts: { label: string; value: number; editable?: boolean; onChange?: (v: number) => void }[];
  total: number;
  onRoll?: () => void;
}) {
  return (
    <div className="flex items-end justify-center gap-1.5 flex-wrap mt-1">
      {parts.map((p, i) => (
        <React.Fragment key={p.label + i}>
          {i > 0 && <span className="pb-4 text-lg font-bold">+</span>}
          {p.editable ? (
            <div className="flex flex-col items-center">
              <input type="number" value={p.value}
                onChange={(e) => p.onChange?.(parseInt(e.target.value || "0", 10))}
                className="w-12 h-9 text-center border-2 border-black rounded-md bg-white font-display font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/40" />
              <div className="text-[9px] uppercase font-bold">{p.label}</div>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="w-12 h-9 flex items-center justify-center border-2 border-black rounded-md bg-white/70 font-display font-bold tabular-nums">
                {p.value}
              </div>
              <div className="text-[9px] uppercase font-bold">{p.label}</div>
            </div>
          )}
        </React.Fragment>
      ))}
      <span className="pb-4 text-lg font-bold">=</span>
      <div className="flex flex-col items-center">
        <div className="min-w-14 h-9 px-2 flex items-center justify-center border-2 border-black rounded-md bg-black text-white font-display font-bold tabular-nums text-lg">
          {formatMod(total)}
        </div>
        <div className="text-[9px] uppercase font-bold">TOTAL</div>
      </div>
      {onRoll && (
        <button type="button" onClick={onRoll} className="pb-4 ml-1 text-primary hover:scale-110 transition" title="Rolar 1d20 + total">
          <Dices className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}

function BoxNum({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <input type="number" value={value} onChange={(e) => onChange(parseInt(e.target.value || "0", 10))}
        className="w-16 h-10 text-center border-2 border-black rounded-md bg-white font-display font-bold text-lg tabular-nums focus:outline-none" />
      <div className="text-[9px] uppercase font-bold">{label}</div>
    </div>
  );
}

function CircleField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <svg viewBox="0 0 100 100" className="w-20 h-20 drop-shadow-[2px_2px_0_rgba(0,0,0,0.4)]">
          <circle cx="50" cy="50" r="46" fill="#fdfaf1" stroke="#111" strokeWidth="3" />
        </svg>
        <input type="number" value={value} onChange={(e) => onChange(parseInt(e.target.value || "0", 10))}
          className="absolute inset-0 bg-transparent text-center font-display font-bold text-2xl focus:outline-none" />
      </div>
      <div className="text-xs font-bold mt-0.5">{label}</div>
    </div>
  );
}

function PlusSign() { return <span className="text-lg font-bold pb-3">+</span>; }

function ShieldMini({
  label, value, onChange, readonly, small,
}: { label: string; value: number; onChange?: (v: number) => void; readonly?: boolean; small?: boolean }) {
  const size = small ? "w-10 h-12" : "w-12 h-14";
  return (
    <div className="flex flex-col items-center">
      <div className={`${size} relative`}>
        <svg viewBox="0 0 40 48" className="absolute inset-0 w-full h-full">
          <path d="M20 2 L37 8 L37 26 Q37 40 20 46 Q3 40 3 26 L3 8 Z" fill="#fdfaf1" stroke="#111" strokeWidth="2" />
        </svg>
        {readonly ? (
          <div className="absolute inset-0 flex items-center justify-center font-display font-bold text-base tabular-nums">
            {value}
          </div>
        ) : (
          <input type="number" value={value} onChange={(e) => onChange?.(parseInt(e.target.value || "0", 10))}
            className="absolute inset-0 bg-transparent text-center font-display font-bold text-base focus:outline-none" />
        )}
      </div>
      <div className="text-[9px] font-bold uppercase mt-0.5">{label}</div>
    </div>
  );
}

function BigShieldCA({ value }: { value: number }) {
  return (
    <div className="relative w-24 h-28 drop-shadow-[4px_4px_0_rgba(0,0,0,0.4)]">
      <svg viewBox="0 0 100 120" className="w-full h-full">
        <path d="M50 4 L92 18 L92 62 Q92 96 50 116 Q8 96 8 62 L8 18 Z" fill="#111" stroke="#111" strokeWidth="3" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display font-bold text-white text-3xl tabular-nums">{value}</span>
        <span className="text-[10px] text-white font-bold tracking-widest">CA</span>
      </div>
    </div>
  );
}

/* ---------- Armas ---------- */
function ArmaBox({
  label, weapon, onChange, onRoll,
}: {
  label: string;
  weapon?: Weapon;
  onChange: (w: Weapon) => void;
  onRoll: (formula: string, label?: string, type?: string) => void;
}) {
  const w = weapon ?? { id: newId(), name: "" };
  return (
    <PaperBox className="p-3">
      <div className="text-center"><SectionTag>{label}</SectionTag></div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        <HeaderCell>Nome</HeaderCell>
        <HeaderCell>Tipo</HeaderCell>
        <HeaderCell>Dano</HeaderCell>
        <HeaderCell>Crítico</HeaderCell>
        <Input className="paper-input col-span-1" value={w.name} onChange={(e) => onChange({ ...w, name: e.target.value })} />
        <Input className="paper-input col-span-1" value={w.type ?? ""} onChange={(e) => onChange({ ...w, type: e.target.value })} />
        <div className="flex items-center gap-1">
          <Input className="paper-input" value={w.damage ?? ""} onChange={(e) => onChange({ ...w, damage: e.target.value })} placeholder="1d8" />
          {w.damage && (
            <button type="button" onClick={() => onRoll(w.damage!, `Dano · ${w.name || label}`, "damage")}
              className="text-primary hover:scale-110" title="Rolar dano">
              <Dices className="h-4 w-4" />
            </button>
          )}
        </div>
        <Input className="paper-input col-span-1" value={w.critical ?? ""} onChange={(e) => onChange({ ...w, critical: e.target.value })} />
      </div>
      {/* Trilha de bolinhas de munição */}
      <div className="mt-3">
        <AmmoTrack ammo={w.ammo ?? ""} onChange={(v) => onChange({ ...w, ammo: v })} />
      </div>
      <Textarea rows={2} value={w.description ?? ""} onChange={(e) => onChange({ ...w, description: e.target.value })}
        placeholder="Descrição / observações"
        className="paper-textarea mt-2" />
    </PaperBox>
  );
}

function AmmoTrack({ ammo, onChange }: { ammo: string; onChange: (v: string) => void }) {
  // ammo formato: "used/total", ex "3/10"; se vazio, sem munição
  const [usedStr, totalStr] = ammo.split("/");
  const total = Math.max(0, Math.min(20, parseInt(totalStr || "0", 10) || 0));
  const used = Math.max(0, Math.min(total, parseInt(usedStr || "0", 10) || 0));
  return (
    <div className="flex items-center gap-2">
      <div className="text-[10px] uppercase font-bold">Munição</div>
      <input type="number" value={total} min={0} max={20}
        onChange={(e) => onChange(`${used}/${e.target.value}`)}
        className="w-14 h-6 text-center border-2 border-black rounded bg-white text-xs" />
      <div className="flex gap-0.5 flex-wrap">
        {Array.from({ length: total }, (_, i) => {
          const isUsed = i < used;
          return (
            <button
              key={i}
              type="button"
              onClick={() => onChange(`${isUsed ? i : i + 1}/${total}`)}
              className={`w-3.5 h-3.5 rounded-full border-2 border-black ${isUsed ? "bg-black" : "bg-white"}`}
              title={isUsed ? "Usada — clique pra recarregar até aqui" : "Disponível — clique pra usar"}
            />
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Itens Mágicos grid ---------- */
function MagicItemsGrid({
  items, onChange, onRoll,
}: {
  items: InvItem[];
  onChange: (v: InvItem[]) => void;
  onRoll: (formula: string, label?: string, type?: string) => void;
}) {
  const rows = 8;
  const list = [...items];
  while (list.length < rows) list.push({ id: newId(), name: "", category: "mágico" });
  return (
    <div>
      <div className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-1 mb-1">
        <HeaderCell>Nome do item</HeaderCell>
        <HeaderCell>Tipo</HeaderCell>
        <HeaderCell>Dano</HeaderCell>
        <HeaderCell>Crítico</HeaderCell>
        <span />
      </div>
      <div className="space-y-1">
        {list.slice(0, Math.max(rows, list.length)).map((it, i) => (
          <div key={it.id + i} className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] gap-1">
            <Input className="paper-input" value={it.name} onChange={(e) => update(i, { ...it, name: e.target.value })} />
            <Input className="paper-input" value={it.category === "mágico" ? "" : it.category ?? ""} onChange={(e) => update(i, { ...it, category: e.target.value || "mágico" })} placeholder="tipo" />
            <div className="flex items-center gap-1">
              <Input className="paper-input" value={(it as unknown as { damage?: string }).damage ?? ""}
                onChange={(e) => update(i, { ...(it as InvItem & { damage?: string }), damage: e.target.value } as InvItem)} placeholder="1d6" />
              {(it as unknown as { damage?: string }).damage && (
                <button type="button" onClick={() => onRoll((it as unknown as { damage?: string }).damage!, it.name, "damage")}
                  className="text-primary hover:scale-110" title="Rolar">
                  <Dices className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <Input className="paper-input" value={(it as unknown as { critical?: string }).critical ?? ""}
              onChange={(e) => update(i, { ...(it as InvItem & { critical?: string }), critical: e.target.value } as InvItem)} />
            <button type="button" className="text-black/40 hover:text-destructive"
              onClick={() => onChange(list.filter((_, idx) => idx !== i))}>
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  function update(idx: number, next: InvItem) {
    const arr = [...list];
    arr[idx] = next;
    // remove trailing empties
    while (arr.length > rows && !arr[arr.length - 1].name) arr.pop();
    onChange(arr.filter((_, i) => i < rows || arr[i].name));
  }
}

/* ---------- Itens (tabela grande) ---------- */
function ItemsTable({ items, onChange }: { items: InvItem[]; onChange: (v: InvItem[]) => void }) {
  const list = [...items];
  return (
    <div>
      <div className="grid grid-cols-[3fr_1fr_auto] gap-1 mb-1">
        <HeaderCell>Nome do item</HeaderCell>
        <HeaderCell>Quantidade</HeaderCell>
        <span />
      </div>
      <div className="space-y-1">
        {list.map((it, i) => (
          <div key={it.id + i} className="grid grid-cols-[3fr_1fr_auto] gap-1">
            <Input className="paper-input" value={it.name}
              onChange={(e) => onChange(list.map((x, idx) => idx === i ? { ...x, name: e.target.value } : x))} />
            <Input type="number" className="paper-input" value={it.quantity ?? 1}
              onChange={(e) => onChange(list.map((x, idx) => idx === i ? { ...x, quantity: parseInt(e.target.value || "0", 10) } : x))} />
            <button type="button" className="text-black/40 hover:text-destructive"
              onClick={() => onChange(list.filter((_, idx) => idx !== i))}>
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
      <Button variant="outline" size="sm" className="mt-2 paper-button"
        onClick={() => onChange([...list, { id: newId(), name: "", quantity: 1 }])}>
        <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar item
      </Button>
    </div>
  );
}

/* ---------- Status ---------- */
function StatusRow({
  label, value, onChange, onChangeStr, textual, rightExtra,
}: {
  label: string;
  value: number | string;
  onChange?: (v: number) => void;
  onChangeStr?: (v: string) => void;
  textual?: boolean;
  rightExtra?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 border-b border-black/60 pb-1">
      <span className="text-xs font-bold uppercase w-28">{label}:</span>
      {textual ? (
        <input value={value as string} onChange={(e) => onChangeStr?.(e.target.value)}
          className="flex-1 bg-transparent focus:outline-none text-sm py-0.5" />
      ) : (
        <input type="number" value={value as number} onChange={(e) => onChange?.(parseInt(e.target.value || "0", 10))}
          className="flex-1 bg-transparent focus:outline-none text-sm py-0.5 font-display font-bold tabular-nums" />
      )}
      {rightExtra}
    </div>
  );
}

function SlotField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <div className="text-center text-xs font-bold uppercase tracking-wider py-1 border-2 border-black rounded-full bg-white shadow-[2px_2px_0_rgba(0,0,0,0.5)]">
        {label}
      </div>
      <input value={value} onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full bg-black/5 border-2 border-black/40 rounded-md h-8 px-2 text-sm focus:outline-none focus:border-black" />
    </div>
  );
}

function ValRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-2 border-b border-black/60 pb-1">
      <span className="text-sm font-bold uppercase w-16">{label}:</span>
      <input value={value} onChange={(e) => onChange(e.target.value)}
        className="flex-1 bg-transparent focus:outline-none text-sm py-0.5 font-display font-bold tabular-nums" />
    </div>
  );
}

/* ---------- Dano corporal / silhueta ---------- */
function BodySilhouette({
  body, onChange,
}: {
  body: BodyDamageJson;
  onChange: (v: BodyDamageJson) => void;
}) {
  const parts: { key: BodyKey; label: string; pos: string }[] = [
    { key: "head", label: "Cabeça", pos: "top-3 left-1/2 -translate-x-1/2" },
    { key: "arm_right", label: "Linha do peito", pos: "top-28 right-2" },
    { key: "torso", label: "Cintura", pos: "top-48 left-2" },
    { key: "arm_left", label: "Meio da canela", pos: "bottom-24 left-2" },
    { key: "leg_right", label: "Joelho", pos: "bottom-28 right-2" },
    { key: "leg_left", label: "Pés no chão", pos: "bottom-2 left-1/2 -translate-x-1/2" },
  ];

  return (
    <PaperBox className="p-3">
      <div className="text-center"><SectionTag>Dano Corporal</SectionTag></div>
      <div className="relative mx-auto mt-3 w-[240px] h-[340px]">
        {/* silhueta simples */}
        <svg viewBox="0 0 100 140" className="absolute inset-0 w-full h-full opacity-90">
          <circle cx="50" cy="14" r="9" fill="#fdfaf1" stroke="#111" strokeWidth="1.2" />
          <path d="M42 24 L58 24 L64 32 L74 44 L72 76 L58 74 L58 100 L60 130 L54 132 L50 106 L46 132 L40 130 L42 100 L42 74 L28 76 L26 44 L36 32 Z"
            fill="#fdfaf1" stroke="#111" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
        {parts.map((p) => {
          const st = body[p.key] ?? { condition: "ok" as BodyCondition };
          const meta = BODY_CONDITION_META[st.condition];
          return (
            <div key={p.key} className={`absolute ${p.pos} max-w-[110px]`}>
              <div className={`text-[9px] font-bold uppercase text-center px-2 py-0.5 rounded-full border-2 border-black shadow-[1px_1px_0_rgba(0,0,0,0.5)] ${meta.cls}`}>
                {p.label}
              </div>
              <select
                value={st.condition}
                onChange={(e) => onChange({ ...body, [p.key]: { ...st, condition: e.target.value as BodyCondition } })}
                className="mt-1 w-full text-[10px] text-center bg-white border border-black/50 rounded"
              >
                {(Object.keys(BODY_CONDITION_META) as BodyCondition[]).map((c) => (
                  <option key={c} value={c}>{BODY_CONDITION_META[c].label}</option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    </PaperBox>
  );
}

/* ---------- Círculos (habilidades) ---------- */
function CircleCard({
  index, notebook, onChange,
}: {
  index: number;
  notebook: Notebook;
  onChange: (n: Notebook) => void;
}) {
  return (
    <PaperBox className="p-3">
      <div className="flex items-center justify-between">
        <SectionTag>Círculo {index}</SectionTag>
        <Input className="paper-input h-7 max-w-[160px]" value={notebook.name}
          onChange={(e) => onChange({ ...notebook, name: e.target.value })} />
      </div>
      <div className="grid grid-cols-[2fr_1fr_1fr] gap-2 mt-2">
        <div>
          <div className="text-[9px] uppercase font-bold">Nome da habilidade</div>
          <Input className="paper-input" value={notebook.ability_name ?? ""}
            onChange={(e) => onChange({ ...notebook, ability_name: e.target.value })} />
        </div>
        <div>
          <div className="text-[9px] uppercase font-bold">Custo</div>
          <Input className="paper-input" value={notebook.cost ?? ""}
            onChange={(e) => onChange({ ...notebook, cost: e.target.value })} />
        </div>
        <div>
          <div className="text-[9px] uppercase font-bold">Dano</div>
          <Input className="paper-input"
            value={(notebook as unknown as { damage?: string }).damage ?? ""}
            onChange={(e) => onChange({ ...(notebook as Notebook & { damage?: string }), damage: e.target.value } as Notebook)} />
        </div>
      </div>
      <Textarea rows={8} value={notebook.text ?? ""}
        onChange={(e) => onChange({ ...notebook, text: e.target.value })}
        className="paper-textarea mt-2"
        placeholder="Descrição, regras, evolução, anotações…" />
    </PaperBox>
  );
}

function HeaderCell({ children }: { children: React.ReactNode }) {
  return <div className="text-[9px] uppercase font-bold tracking-wider text-center border-b border-black/70">{children}</div>;
}
