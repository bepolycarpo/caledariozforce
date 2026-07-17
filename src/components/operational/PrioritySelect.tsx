import { memo } from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  OPERATIONAL_PRIORITIES,
  normalizePriority,
  priorityDescription,
  priorityLabel,
  type OperationalPriority,
} from "@/lib/operational-priority";

interface Props {
  value: OperationalPriority | string | null | undefined;
  onChange: (v: OperationalPriority) => void;
  id?: string;
  label?: string;
  disabled?: boolean;
  /** Se true, mostra descrição embaixo do select. */
  showDescription?: boolean;
}

function PrioritySelectBase({
  value,
  onChange,
  id = "operational-priority",
  label = "Prioridade",
  disabled,
  showDescription = true,
}: Props) {
  const current = normalizePriority(value);
  return (
    <div className="grid gap-1.5" data-help-id="operational-priority">
      <Label htmlFor={id}>{label}</Label>
      <Select value={current} onValueChange={(v) => onChange(v as OperationalPriority)} disabled={disabled}>
        <SelectTrigger id={id} aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {OPERATIONAL_PRIORITIES.map((p) => (
            <SelectItem key={p} value={p}>
              {priorityLabel(p)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {showDescription && (
        <p className="text-[11px] text-muted-foreground">{priorityDescription(current)}</p>
      )}
    </div>
  );
}

export const PrioritySelect = memo(PrioritySelectBase);
