import { memo, useCallback } from "react";
import { Plus, ChevronDown, LayoutGrid, List as ListIcon, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DAILY_KINDS, KIND_META, type DailyKind } from "@/lib/daily";
import type { ViewMode } from "@/components/daily/types";

interface Props {
  filteredCount: number;
  totalCount: number;
  view: ViewMode;
  onViewChange: (v: ViewMode) => void;
  onExport: () => void;
  exportDisabled: boolean;
  onNew: (kind: DailyKind) => void;
}

function DailyHeaderBase({
  filteredCount, totalCount, view, onViewChange, onExport, exportDisabled, onNew,
}: Props) {
  const setGrid = useCallback(() => onViewChange("grid"), [onViewChange]);
  const setList = useCallback(() => onViewChange("list"), [onViewChange]);

  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold flex items-center gap-2">
          Dia a Dia ZFORCE
          <span className="text-xs font-normal text-muted-foreground tabular-nums">
            · {filteredCount}
            {filteredCount !== totalCount ? ` de ${totalCount}` : ""}
          </span>
        </h2>
        <p className="text-sm text-muted-foreground">
          Produções, roteiros e planejamento de gravação — tudo em um só lugar.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <div className="hidden sm:flex items-center border rounded-md p-0.5 bg-muted/40">
          <button
            type="button"
            onClick={setGrid}
            className={`px-2 py-1 rounded flex items-center gap-1 text-xs transition ${view === "grid" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            aria-pressed={view === "grid"}
            aria-label="Modo grade"
          ><LayoutGrid className="h-3.5 w-3.5" /> Grade</button>
          <button
            type="button"
            onClick={setList}
            className={`px-2 py-1 rounded flex items-center gap-1 text-xs transition ${view === "list" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            aria-pressed={view === "list"}
            aria-label="Modo lista"
          ><ListIcon className="h-3.5 w-3.5" /> Lista</button>
        </div>
        <Button size="sm" variant="outline" onClick={onExport} disabled={exportDisabled} title="Exportar CSV">
          <Download className="h-4 w-4 sm:mr-1.5" /> <span className="hidden sm:inline">Exportar</span>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" data-help-id="daily-new-button">
              <Plus className="h-4 w-4 mr-1.5" /> Novo
              <ChevronDown className="h-3.5 w-3.5 ml-1 opacity-70" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {DAILY_KINDS.map((k) => {
              const m = KIND_META[k]; const Icon = m.icon;
              return (
                <DropdownMenuItem key={k} onClick={() => onNew(k)}>
                  <Icon className={`h-4 w-4 mr-2 ${m.accent}`} /> {m.label}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

export const DailyHeader = memo(DailyHeaderBase);
