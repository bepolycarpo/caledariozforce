import { memo } from "react";
import { DailyListRow } from "@/components/daily/DailyListRow";
import type { DailyItem } from "@/lib/daily";

interface Props {
  items: DailyItem[];
  onOpen: (id: string) => void;
  onDuplicate: (id: string) => void;
  onPrint: (id: string) => void;
  onDelete: (id: string) => void;
  onComplete: (id: string) => void;
  onUncomplete: (id: string) => void;
}

function ListModeBase({ items, onOpen, onDuplicate, onPrint, onDelete, onComplete, onUncomplete }: Props) {
  return (
    <div className="bg-card border rounded-lg overflow-hidden">
      <div className="grid grid-cols-[auto_1fr_auto] sm:grid-cols-[auto_2fr_1fr_1fr_auto_auto] gap-3 px-3 py-2 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold border-b bg-muted/30">
        <span>Tipo</span>
        <span>Título</span>
        <span className="hidden sm:inline">Responsável</span>
        <span className="hidden sm:inline">Data</span>
        <span className="hidden sm:inline text-right">Progresso</span>
        <span></span>
      </div>
      <ul className="divide-y">
        {items.map((it) => (
          <DailyListRow
            key={it.id}
            item={it}
            onOpen={onOpen}
            onDuplicate={onDuplicate}
            onPrint={onPrint}
            onDelete={onDelete}
            onComplete={onComplete}
            onUncomplete={onUncomplete}
          />
        ))}
      </ul>
    </div>
  );
}

export const ListMode = memo(ListModeBase);
