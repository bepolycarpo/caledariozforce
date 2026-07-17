import { memo } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Ban } from "lucide-react";

interface Props {
  value: boolean;
  onChange: (v: boolean) => void;
  id?: string;
  disabled?: boolean;
}

function BlockedToggleBase({ value, onChange, id = "operational-blocked", disabled }: Props) {
  return (
    <div
      className="flex items-start gap-3 rounded-md border bg-card/40 px-3 py-2.5"
      data-help-id="operational-blocked-toggle"
    >
      <Switch
        id={id}
        checked={value}
        onCheckedChange={onChange}
        disabled={disabled}
        aria-describedby={`${id}-desc`}
      />
      <div className="grid gap-0.5">
        <Label htmlFor={id} className="cursor-pointer inline-flex items-center gap-1.5">
          <Ban aria-hidden className="h-3.5 w-3.5 text-destructive" />
          Este item está bloqueado
        </Label>
        <p id={`${id}-desc`} className="text-[11px] text-muted-foreground">
          Marque quando o item não consegue avançar por depender de pessoa, decisão, informação ou recurso.
        </p>
      </div>
    </div>
  );
}

export const BlockedToggle = memo(BlockedToggleBase);
