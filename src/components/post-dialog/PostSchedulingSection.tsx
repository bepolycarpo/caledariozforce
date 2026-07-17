import { memo } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DateQuickShortcuts } from "@/components/DateQuickShortcuts";
import { POST_TYPES } from "@/lib/posts";

interface Props {
  date: string;
  time: string;
  type: string;
  onDateChange: (v: string) => void;
  onTimeChange: (v: string) => void;
  onTypeChange: (v: string) => void;
}

/**
 * Renderiza 3 células (Data / Hora / Tipo) para uma grid de 4 colunas — a
 * quarta célula é o `PostStatusSection`. O `<div>` externo é o container de
 * grid definido pelo shell do PostDialog.
 */
function PostSchedulingSectionBase({
  date,
  time,
  type,
  onDateChange,
  onTimeChange,
  onTypeChange,
}: Props) {
  return (
    <>
      <div className="grid gap-2">
        <Label>Data</Label>
        <Input type="date" value={date} onChange={(e) => onDateChange(e.target.value)} />
        <DateQuickShortcuts value={date} onChange={onDateChange} />
      </div>
      <div className="grid gap-2">
        <Label>Hora</Label>
        <Input type="time" value={time} onChange={(e) => onTimeChange(e.target.value)} />
      </div>
      <div className="grid gap-2">
        <Label>Tipo</Label>
        <Select value={type} onValueChange={onTypeChange}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {POST_TYPES.map((t) => (
              <SelectItem key={t.value} value={t.value}>
                {t.value}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </>
  );
}

export const PostSchedulingSection = memo(PostSchedulingSectionBase);
