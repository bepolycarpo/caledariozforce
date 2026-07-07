import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ProductionData, ProductionEquipItem } from "@/lib/daily";

interface Props {
  value: ProductionData;
  onChange: (v: ProductionData) => void;
  usage: string;
  onUsageChange: (v: string) => void;
}

const GROUPS: Array<{ key: keyof Omit<ProductionData, "usage">; label: string }> = [
  { key: "cameras", label: "Câmeras" },
  { key: "audio", label: "Áudio" },
  { key: "stabilization", label: "Estabilização" },
  { key: "lighting", label: "Iluminação" },
  { key: "energy", label: "Energia" },
];

export function ProductionForm({ value, onChange, usage, onUsageChange }: Props) {
  const setGroup = (key: keyof Omit<ProductionData, "usage">, items: ProductionEquipItem[]) => {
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
              key={g.key as string}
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
