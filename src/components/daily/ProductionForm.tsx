import { useMemo, useState } from "react";
import { Plus, Trash2, Check, X, ListPlus, Search } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useEquipment } from "@/hooks/use-equipment";
import { categoryMeta, type Equipment } from "@/lib/equipment";
import type { ProductionData, ProductionEquipItem } from "@/lib/daily";

interface Props {
  value: ProductionData;
  onChange: (v: ProductionData) => void;
  usage: string;
  onUsageChange: (v: string) => void;
}

type EquipListKey = "cameras" | "audio" | "stabilization" | "lighting" | "energy";

const GROUPS: Array<{ key: EquipListKey; label: string; types: string[] }> = [
  { key: "cameras",       label: "Câmeras",       types: ["Câmera", "Lente"] },
  { key: "audio",         label: "Áudio",         types: ["Microfone", "Áudio"] },
  { key: "stabilization", label: "Estabilização", types: ["Tripé"] },
  { key: "lighting",      label: "Iluminação",    types: ["Iluminação"] },
  { key: "energy",        label: "Energia",       types: ["Bateria", "Cartão de Memória"] },
];

/** Sugere tipos de equipamento cadastrado a partir do rótulo da linha. */
function suggestTypes(label: string, fallback: string[]): string[] {
  const l = label.toLowerCase();
  if (l.includes("câmera") || l.includes("camera")) return ["Câmera"];
  if (l.includes("lente")) return ["Lente"];
  if (l.includes("microfone") || l.includes("lapela")) return ["Microfone"];
  if (l.includes("áudio") || l.includes("audio") || l.includes("gravador")) return ["Áudio", "Microfone"];
  if (l.includes("tripé") || l.includes("tripe") || l.includes("cabeça") || l.includes("cabeca") || l.includes("joelho") || l.includes("gimbal") || l.includes("slider")) return ["Tripé"];
  if (l.includes("luz") || l.includes("softbox") || l.includes("led") || l.includes("ilumin") || l.includes("ring")) return ["Iluminação"];
  if (l.includes("bateria") || l.includes("powerbank") || l.includes("power bank") || l.includes("carregador")) return ["Bateria"];
  if (l.includes("cartão") || l.includes("cartao") || l.includes("memória") || l.includes("memoria") || l.includes("espaço") || l.includes("espaco")) return ["Cartão de Memória"];
  return fallback;
}

/** Recalcula linked_equipment_ids como união dos ids das linhas. */
function recomputeLinked(v: ProductionData): string[] {
  const set = new Set<string>();
  const groups: ProductionEquipItem[][] = [v.cameras, v.audio, v.stabilization, v.lighting, v.energy];
  for (const g of groups) {
    if (!Array.isArray(g)) continue;
    for (const it of g) (it.equipment_ids ?? []).forEach((id) => set.add(id));
  }
  (v.extra_equipment ?? []).forEach((it) => (it.equipment_ids ?? []).forEach((id) => set.add(id)));
  return Array.from(set);
}

export function ProductionForm({ value, onChange, usage, onUsageChange }: Props) {
  const commit = (next: ProductionData) => {
    onChange({ ...next, linked_equipment_ids: recomputeLinked(next) });
  };

  const setGroup = (key: EquipListKey, items: ProductionEquipItem[]) => {
    commit({ ...value, [key]: items });
  };

  return (
    <div className="space-y-6">
      <div>
        <Label htmlFor="usage" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
          Utilização
        </Label>
        <Input
          id="usage"
          value={usage}
          onChange={(e) => onUsageChange(e.target.value)}
          placeholder="Ex.: Bom dia / Reels / YouTube"
          className="mt-1.5"
        />
      </div>

      {/* Equipamentos — 5 grupos em cards, com seleção inline dos cadastrados */}
      <div>
        <h3 className="text-sm font-semibold mb-2">Equipamentos</h3>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {GROUPS.map((g) => (
            <EquipGroup
              key={g.key}
              label={g.label}
              items={value[g.key]}
              defaultTypes={g.types}
              onChange={(items) => setGroup(g.key, items)}
            />
          ))}
        </div>
      </div>

      {/* Configuração de gravação (Sim/Não) */}
      <YesNoGroup
        label="Configuração de gravação"
        items={value.config}
        onChange={(items) => commit({ ...value, config: items })}
      />

      {/* Finalização (Sim/Não) */}
      <YesNoGroup
        label="Finalização"
        items={value.finalization}
        onChange={(items) => commit({ ...value, finalization: items })}
      />

      {/* Outros equipamentos avulsos */}
      <ExtraEquipmentList
        items={value.extra_equipment ?? []}
        onChange={(items) => commit({ ...value, extra_equipment: items })}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Popover: escolher cadastrados                                       */
/* ------------------------------------------------------------------ */
function EquipmentPicker({
  selectedIds,
  onChange,
  types,
  buttonLabel,
}: {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  types: string[];
  buttonLabel: string;
}) {
  const { equipment, loading } = useEquipment();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return equipment
      .filter((e) => (types.length === 0 ? true : types.includes(e.type)))
      .filter((e) => (q ? `${e.number} ${e.name} ${e.type} ${e.subtype ?? ""}`.toLowerCase().includes(q) : true))
      .sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name, "pt-BR"));
  }, [equipment, query, types]);

  const toggle = (id: string) => {
    if (selectedIds.includes(id)) onChange(selectedIds.filter((x) => x !== id));
    else onChange([...selectedIds, id]);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 text-[11px] gap-1"
        >
          <ListPlus className="h-3 w-3" />
          {buttonLabel}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-2">
        <div className="relative mb-2">
          <Search className="h-3.5 w-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={types.length ? `Buscar em ${types.join(" · ")}` : "Buscar…"}
            className="h-7 pl-7 text-xs"
            autoFocus
          />
        </div>
        <div className="max-h-64 overflow-y-auto border rounded-sm divide-y">
          {loading ? (
            <p className="text-xs text-muted-foreground text-center py-4">Carregando…</p>
          ) : filtered.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-4">
              {equipment.length === 0 ? "Nenhum equipamento cadastrado." : "Nenhum equipamento nesta categoria."}
            </p>
          ) : (
            filtered.map((e) => {
              const meta = categoryMeta(e.type);
              const Icon = meta.icon;
              const checked = selectedIds.includes(e.id);
              return (
                <label
                  key={e.id}
                  className="flex items-center gap-2 px-2 py-1.5 text-sm cursor-pointer hover:bg-muted/50"
                >
                  <Checkbox checked={checked} onCheckedChange={() => toggle(e.id)} />
                  <Icon className={`h-3.5 w-3.5 ${meta.color}`} />
                  <span className="flex-1 truncate">
                    <span className="text-muted-foreground text-xs mr-1">#{e.number}</span>
                    {e.name}
                    {e.subtype && <span className="text-[10px] text-muted-foreground ml-1">· {e.subtype}</span>}
                  </span>
                </label>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/* ------------------------------------------------------------------ */
/* Grupo com checkbox + picker inline por linha                        */
/* ------------------------------------------------------------------ */
function EquipGroup({
  label,
  items,
  onChange,
  defaultTypes,
}: {
  label: string;
  items: ProductionEquipItem[];
  onChange: (items: ProductionEquipItem[]) => void;
  defaultTypes: string[];
}) {
  const { equipment } = useEquipment();
  const equipById = useMemo(() => new Map(equipment.map((e) => [e.id, e])), [equipment]);

  const doneCount = items.filter((i) => i.checked || (i.equipment_ids ?? []).length > 0).length;

  const updateItem = (idx: number, patch: Partial<ProductionEquipItem>) => {
    const next = items.slice();
    next[idx] = { ...next[idx], ...patch };
    onChange(next);
  };

  return (
    <div className="border rounded-md p-3 bg-card">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">{label}</h4>
        <span className="text-[10px] text-muted-foreground tabular-nums">{doneCount}/{items.length}</span>
      </div>
      <div className="space-y-2.5">
        {items.map((it, idx) => {
          const types = suggestTypes(it.label, defaultTypes);
          const selectedIds = it.equipment_ids ?? [];
          const selected = selectedIds.map((id) => equipById.get(id)).filter(Boolean) as Equipment[];
          const rowChecked = it.checked || selectedIds.length > 0;
          return (
            <div key={it.key} className="rounded-md border bg-background/40 p-2">
              <div className="flex items-start gap-2">
                <Checkbox
                  id={`chk-${it.key}`}
                  checked={rowChecked}
                  onCheckedChange={(v) => updateItem(idx, { checked: !!v })}
                  className="mt-0.5"
                />
                <label
                  htmlFor={`chk-${it.key}`}
                  className={`flex-1 text-sm font-medium cursor-pointer select-none ${rowChecked ? "text-foreground" : ""}`}
                >
                  {it.label}
                </label>
                <EquipmentPicker
                  selectedIds={selectedIds}
                  onChange={(ids) => updateItem(idx, { equipment_ids: ids, checked: ids.length > 0 ? true : it.checked })}
                  types={types}
                  buttonLabel={selected.length > 0 ? `${selected.length} escolhido${selected.length > 1 ? "s" : ""}` : "Escolher"}
                />
              </div>
              {selected.length > 0 && (
                <div className="mt-2 ml-6 flex flex-wrap gap-1.5">
                  {selected.map((e) => {
                    const meta = categoryMeta(e.type);
                    const Icon = meta.icon;
                    return (
                      <Badge key={e.id} variant="secondary" className="gap-1 pl-1.5 h-5">
                        <Icon className={`h-3 w-3 ${meta.color}`} />
                        <span className="text-[11px]">#{e.number} {e.name}</span>
                        <button
                          type="button"
                          onClick={() => updateItem(idx, { equipment_ids: selectedIds.filter((x) => x !== e.id) })}
                          className="ml-0.5 text-muted-foreground hover:text-destructive"
                          aria-label="Remover"
                        >
                          ×
                        </button>
                      </Badge>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Grupo Sim/Não (Configuração e Finalização)                          */
/* ------------------------------------------------------------------ */
function YesNoGroup({
  label,
  items,
  onChange,
}: {
  label: string;
  items: ProductionEquipItem[];
  onChange: (items: ProductionEquipItem[]) => void;
}) {
  const answered = items.filter((i) => i.answer === "yes" || i.answer === "no").length;
  const doneOk = items.filter((i) => i.answer === "yes").length;

  const setAnswer = (idx: number, answer: "yes" | "no") => {
    const next = items.slice();
    next[idx] = { ...next[idx], answer, checked: answer === "yes" };
    onChange(next);
  };

  return (
    <div className="border rounded-md p-3 bg-card">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">{label}</h4>
        <span className="text-[10px] text-muted-foreground tabular-nums">
          {doneOk} sim · {answered}/{items.length}
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {items.map((it, idx) => {
          const ans = it.answer ?? (it.checked ? "yes" : null);
          return (
            <div
              key={it.key}
              className={`flex items-center justify-between gap-3 rounded-md border px-3 py-2 transition ${
                ans === "yes"
                  ? "border-emerald-500/40 bg-emerald-500/5"
                  : ans === "no"
                  ? "border-destructive/40 bg-destructive/5"
                  : "bg-background/40"
              }`}
            >
              <span className="text-sm font-medium">{it.label}</span>
              <div className="inline-flex rounded-md border overflow-hidden shrink-0" role="group" aria-label={it.label}>
                <button
                  type="button"
                  onClick={() => setAnswer(idx, "yes")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium transition ${
                    ans === "yes"
                      ? "bg-emerald-500 text-white"
                      : "bg-background text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-300"
                  }`}
                  aria-pressed={ans === "yes"}
                >
                  <Check className="h-3 w-3" /> Sim
                </button>
                <button
                  type="button"
                  onClick={() => setAnswer(idx, "no")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border-l transition ${
                    ans === "no"
                      ? "bg-destructive text-destructive-foreground"
                      : "bg-background text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  }`}
                  aria-pressed={ans === "no"}
                >
                  <X className="h-3 w-3" /> Não
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Extra equipment (livre)                                             */
/* ------------------------------------------------------------------ */
function ExtraEquipmentList({
  items,
  onChange,
}: {
  items: ProductionEquipItem[];
  onChange: (items: ProductionEquipItem[]) => void;
}) {
  const add = () => {
    const key = `extra_${(typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2))}`;
    onChange([...items, { key, label: "", checked: false, detail: "" }]);
  };
  const remove = (key: string) => onChange(items.filter((i) => i.key !== key));
  const update = (key: string, patch: Partial<ProductionEquipItem>) =>
    onChange(items.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  const done = items.filter((i) => i.checked).length;

  return (
    <div className="border rounded-md p-3 bg-card">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
          Outros equipamentos {items.length > 0 && `· ${done}/${items.length}`}
        </h4>
        <Button type="button" size="sm" variant="outline" onClick={add}>
          <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-3">
          Equipamento não cadastrado? Adicione manualmente aqui.
        </p>
      ) : (
        <div className="space-y-2">
          {items.map((it) => (
            <div key={it.key} className="flex items-center gap-2">
              <Checkbox
                checked={it.checked}
                onCheckedChange={(v) => update(it.key, { checked: !!v })}
                aria-label="Marcar"
              />
              <Input
                value={it.label}
                onChange={(e) => update(it.key, { label: e.target.value })}
                placeholder="Ex.: Case de proteção"
                className={`flex-1 h-8 ${it.checked ? "line-through text-muted-foreground" : ""}`}
              />
              <Input
                value={it.detail ?? ""}
                onChange={(e) => update(it.key, { detail: e.target.value })}
                placeholder="Detalhe"
                className="w-40 h-8 text-xs"
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => remove(it.key)}
                aria-label="Remover"
                className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProductionObservationsField({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <Label htmlFor="obs" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
        Observações
      </Label>
      <Textarea
        id="obs"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        className="mt-1.5"
        placeholder="Ex.: Salvo na pasta Drive 'Bom Dia Minecraft' em vídeos brutos"
      />
    </div>
  );
}
