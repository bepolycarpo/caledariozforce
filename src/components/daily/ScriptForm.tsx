import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ProductionEquipItem, ScriptData } from "@/lib/daily";

interface Props {
  value: ScriptData;
  onChange: (v: ScriptData) => void;
}

export function ScriptForm({ value, onChange }: Props) {
  const toggle = (idx: number, v: boolean) => {
    const next = value.checklist.slice();
    next[idx] = { ...next[idx], checked: v };
    onChange({ ...value, checklist: next });
  };

  return (
    <div className="space-y-5">
      <div>
        <Label htmlFor="script_text" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
          Roteiro
        </Label>
        <Textarea
          id="script_text"
          value={value.script_text}
          onChange={(e) => onChange({ ...value, script_text: e.target.value })}
          rows={14}
          className="mt-1.5 font-mono text-sm leading-relaxed"
          placeholder={`Escreva aqui o roteiro/fala completa.\n\nEx.:\nINTRO — 0:00\n"E aí galera, bem-vindos ao..."\n\nCORPO — 0:30\n...\n\nCTA — final\n"Se inscreva no canal e ativa o sininho..."`}
        />
      </div>

      <div>
        <Label htmlFor="duration" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
          Duração estimada (min)
        </Label>
        <Input
          id="duration"
          type="number"
          min={0}
          step={0.5}
          value={value.estimated_duration_min ?? ""}
          onChange={(e) => {
            const v = e.target.value;
            onChange({ ...value, estimated_duration_min: v === "" ? null : Number(v) });
          }}
          className="mt-1.5 w-32"
          placeholder="Ex.: 3"
        />
      </div>

      <div className="border rounded-md p-3 bg-card">
        <h4 className="text-xs uppercase tracking-wide text-muted-foreground font-semibold mb-2">
          Checklist do roteiro
        </h4>
        <div className="space-y-2">
          {value.checklist.map((it: ProductionEquipItem, idx) => (
            <div key={it.key} className="flex items-center gap-2">
              <Checkbox
                id={`sc-${it.key}`}
                checked={it.checked}
                onCheckedChange={(v) => toggle(idx, !!v)}
              />
              <label
                htmlFor={`sc-${it.key}`}
                className={`text-sm cursor-pointer select-none ${it.checked ? "line-through text-muted-foreground" : ""}`}
              >
                {it.label}
              </label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
