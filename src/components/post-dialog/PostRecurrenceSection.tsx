import { memo, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Props {
  recurrence: string;
  recurrenceCount: number;
  onRecurrenceChange: (v: string) => void;
  onRecurrenceCountChange: (v: number) => void;
}

function PostRecurrenceSectionBase({
  recurrence,
  recurrenceCount,
  onRecurrenceChange,
  onRecurrenceCountChange,
}: Props) {
  const handleCount = useCallback(
    (raw: string) =>
      onRecurrenceCountChange(Math.max(1, Math.min(60, Number(raw) || 1))),
    [onRecurrenceCountChange],
  );

  return (
    <div className="grid gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3">
      <Label className="text-sm font-semibold">Repetir postagem (recorrência)</Label>
      <p className="text-xs text-muted-foreground -mt-1">
        Cria cópias idênticas em datas futuras a partir da data acima. Cada cópia
        pode ser editada individualmente depois.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="grid gap-1">
          <Label className="text-xs">Frequência</Label>
          <Select value={recurrence} onValueChange={onRecurrenceChange}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Não repetir</SelectItem>
              <SelectItem value="daily">Todos os dias</SelectItem>
              <SelectItem value="every2">A cada 2 dias</SelectItem>
              <SelectItem value="weekly">Toda semana (7 dias)</SelectItem>
              <SelectItem value="biweekly">A cada 15 dias</SelectItem>
              <SelectItem value="monthly">Todo mês (30 dias)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1">
          <Label className="text-xs">Quantas repetições?</Label>
          <Input
            type="number"
            min={1}
            max={60}
            value={recurrenceCount}
            disabled={recurrence === "none"}
            onChange={(e) => handleCount(e.target.value)}
          />
        </div>
      </div>
      {recurrence !== "none" && (
        <p className="text-xs text-primary font-medium">
          Serão criadas 1 postagem original + {recurrenceCount} cópias (
          {recurrenceCount + 1} no total).
        </p>
      )}
    </div>
  );
}

export const PostRecurrenceSection = memo(PostRecurrenceSectionBase);
