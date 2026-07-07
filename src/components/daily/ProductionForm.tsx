import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useEquipment } from "@/hooks/use-equipment";
import { categoryMeta } from "@/lib/equipment";
import type { ProductionData, ProductionEquipItem } from "@/lib/daily";

interface Props {
  value: ProductionData;
  onChange: (v: ProductionData) => void;
  usage: string;
  onUsageChange: (v: string) => void;
}

type EquipListKey = "cameras" | "audio" | "stabilization" | "lighting" | "energy";

const GROUPS: Array<{ key: EquipListKey; label: string }> = [
  { key: "cameras", label: "Câmeras" },
  { key: "audio", label: "Áudio" },
  { key: "stabilization", label: "Estabilização" },
  { key: "lighting", label: "Iluminação" },
  { key: "energy", label: "Energia" },
];

export function ProductionForm({ value, onChange, usage, onUsageChange }: Props) {
  const setGroup = (key: EquipListKey, items: ProductionEquipItem[]) => {
    onChange({ ...value, [key]: items });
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

      {/* Equipamentos — 5 grupos em cards */}
      <div>
        <h3 className="text-sm font-semibold mb-2">Equipamentos</h3>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {GROUPS.map((g) => (
            <EquipGroup
              key={g.key}
              label={g.label}
              items={value[g.key]}
              onChange={(items) => setGroup(g.key, items)}
            />
          ))}
        </div>
      </div>

      {/* Configuração de gravação */}
      <EquipGroup
        label="Configuração de gravação"
        items={value.config}
        onChange={(items) => onChange({ ...value, config: items })}
        wide
      />

      {/* Finalização */}
      <EquipGroup
        label="Finalização"
        items={value.finalization}
        onChange={(items) => onChange({ ...value, finalization: items })}
        wide
      />

      {/* Equipamentos cadastrados no sistema */}
      <RegisteredEquipmentPicker
        selectedIds={value.linked_equipment_ids ?? []}
        onChange={(ids) => onChange({ ...value, linked_equipment_ids: ids })}
      />

      {/* Outros equipamentos avulsos */}
      <ExtraEquipmentList
        items={value.extra_equipment ?? []}
        onChange={(items) => onChange({ ...value, extra_equipment: items })}
      />
    </div>
  );
}

function RegisteredEquipmentPicker({
  selectedIds,
  onChange,
}: {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}) {
  const { equipment, loading } = useEquipment();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return equipment
      .filter((e) => (q ? `${e.number} ${e.name} ${e.type} ${e.subtype ?? ""}`.toLowerCase().includes(q) : true))
      .sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name));
  }, [equipment, query]);

  const toggle = (id: string) => {
    if (selectedIds.includes(id)) onChange(selectedIds.filter((x) => x !== id));
    else onChange([...selectedIds, id]);
  };

  const selectedItems = equipment.filter((e) => selectedIds.includes(e.id));

  return (
    <div className="border rounded-md p-3 bg-card">
      <div className="flex items-center justify-between mb-2 gap-2">
        <h4 className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
          Equipamentos cadastrados {selectedIds.length > 0 && `· ${selectedIds.length} selecionado(s)`}
        </h4>
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar…"
          className="h-7 w-40 text-xs"
        />
      </div>

      {selectedItems.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {selectedItems.map((e) => {
            const meta = categoryMeta(e.type);
            const Icon = meta.icon;
            return (
              <Badge key={e.id} variant="secondary" className="gap-1 pl-1.5">
                <Icon className={`h-3 w-3 ${meta.color}`} />
                <span className="text-[11px]">#{e.number} {e.name}</span>
                <button
                  type="button"
                  onClick={() => toggle(e.id)}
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

      <div className="max-h-52 overflow-y-auto border rounded-sm divide-y">
        {loading ? (
          <p className="text-xs text-muted-foreground text-center py-4">Carregando…</p>
        ) : filtered.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">
            {equipment.length === 0 ? "Nenhum equipamento cadastrado ainda." : "Nada encontrado."}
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
                </span>
                <span className="text-[10px] text-muted-foreground">{e.type}</span>
              </label>
            );
          })
        )}
      </div>
    </div>
  );
}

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



function EquipGroup({
  label,
  items,
  onChange,
  wide = false,
}: {
  label: string;
  items: ProductionEquipItem[];
  onChange: (items: ProductionEquipItem[]) => void;
  wide?: boolean;
}) {
  const doneCount = items.filter((i) => i.checked).length;
  return (
    <div className="border rounded-md p-3 bg-card">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">{label}</h4>
        <span className="text-[10px] text-muted-foreground tabular-nums">
          {doneCount}/{items.length}
        </span>
      </div>
      <div className={`space-y-2 ${wide ? "sm:grid sm:grid-cols-2 sm:gap-x-4 sm:space-y-0 sm:[&>*]:mb-2" : ""}`}>
        {items.map((it, idx) => (
          <Row
            key={it.key}
            item={it}
            onToggle={(v) => {
              const next = items.slice();
              next[idx] = { ...it, checked: v };
              onChange(next);
            }}
            onDetail={(v) => {
              const next = items.slice();
              next[idx] = { ...it, detail: v };
              onChange(next);
            }}
          />
        ))}
      </div>
    </div>
  );
}

function Row({
  item,
  onToggle,
  onDetail,
}: {
  item: ProductionEquipItem;
  onToggle: (v: boolean) => void;
  onDetail: (v: string) => void;
}) {
  const [expanded, setExpanded] = useState(!!item.detail);
  return (
    <div className="flex items-start gap-2">
      <Checkbox
        id={`chk-${item.key}`}
        checked={item.checked}
        onCheckedChange={(v) => onToggle(!!v)}
        className="mt-0.5"
      />
      <div className="flex-1 min-w-0">
        <label
          htmlFor={`chk-${item.key}`}
          className={`text-sm cursor-pointer select-none ${item.checked ? "line-through text-muted-foreground" : ""}`}
        >
          {item.label}
        </label>
        {expanded ? (
          <Input
            value={item.detail ?? ""}
            onChange={(e) => onDetail(e.target.value)}
            onBlur={() => { if (!item.detail) setExpanded(false); }}
            placeholder="Detalhe (modelo, quantidade…)"
            className="h-7 mt-1 text-xs"
            autoFocus
          />
        ) : (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="text-[11px] text-muted-foreground/70 hover:text-primary mt-0.5"
          >
            {item.detail || "+ detalhe"}
          </button>
        )}
      </div>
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
