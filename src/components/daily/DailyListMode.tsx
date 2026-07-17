import { memo } from "react";
import {
  Check, Copy, FileText, MoreHorizontal, Printer, RotateCcw, Trash2, Video, ClipboardList,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  KIND_META, STATUS_META, deriveStatus, type DailyItem, type DailyKind,
} from "@/lib/daily";

const KIND_ICON_CLS: Record<DailyKind, { Icon: typeof Video; tint: string; accent: string }> = {
  production: { Icon: Video, tint: "bg-sky-500/10", accent: "text-sky-600 dark:text-sky-400" },
  script: { Icon: FileText, tint: "bg-violet-500/10", accent: "text-violet-600 dark:text-violet-400" },
  recording_day: { Icon: ClipboardList, tint: "bg-amber-500/10", accent: "text-amber-600 dark:text-amber-400" },
};

interface Props {
  items: DailyItem[];
  onOpen: (it: DailyItem) => void;
  onDuplicate: (it: DailyItem) => void;
  onPrint: (it: DailyItem) => void;
  onDelete: (it: DailyItem) => void;
  onComplete: (it: DailyItem) => void;
  onUncomplete: (it: DailyItem) => void;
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
        {items.map((it) => {
          const status = deriveStatus(it);
          const st = STATUS_META[status];
          const km = KIND_ICON_CLS[it.kind];
          return (
            <li key={it.id} className={`grid grid-cols-[auto_1fr_auto] sm:grid-cols-[auto_2fr_1fr_1fr_auto_auto] items-center gap-3 px-3 py-2.5 hover:bg-muted/30 transition group ${status === "overdue" ? "bg-destructive/[0.03]" : ""}`}>
              <button
                onClick={() => onOpen(it)}
                className={`h-7 w-7 rounded-md flex items-center justify-center ${km.tint}`}
                aria-label={KIND_META[it.kind].label}
              >
                <km.Icon className={`h-3.5 w-3.5 ${km.accent}`} />
              </button>
              <button onClick={() => onOpen(it)} className="min-w-0 text-left">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-medium text-sm truncate group-hover:text-primary transition">{it.title}</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-semibold ${st.cls} inline-flex items-center gap-1`}>
                    <span className={`h-1 w-1 rounded-full ${st.dot}`} />{st.short}
                  </span>
                </div>
                <div className="sm:hidden text-[11px] text-muted-foreground truncate">
                  {new Date(it.date + "T00:00:00").toLocaleDateString("pt-BR")}
                  {it.responsible && ` · ${it.responsible}`} · {it.progress}%
                </div>
              </button>
              <span className="hidden sm:block text-sm text-muted-foreground truncate">{it.responsible ?? "—"}</span>
              <span className={`hidden sm:block text-sm ${status === "overdue" ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                {new Date(it.date + "T00:00:00").toLocaleDateString("pt-BR")}
              </span>
              <div className="hidden sm:flex items-center gap-2 min-w-[100px]">
                <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                  <div className={`h-full ${it.progress >= 100 ? "bg-emerald-500" : status === "overdue" ? "bg-destructive" : "bg-primary"}`} style={{ width: `${it.progress}%` }} />
                </div>
                <span className="text-xs text-muted-foreground tabular-nums w-9 text-right">{it.progress}%</span>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Ações">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => onOpen(it)}>Editar</DropdownMenuItem>
                  {it.completed ? (
                    <DropdownMenuItem onSelect={() => onUncomplete(it)}>
                      <RotateCcw className="h-4 w-4 mr-2" /> Desfazer conclusão
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem onSelect={() => onComplete(it)}>
                      <Check className="h-4 w-4 mr-2" /> Marcar como concluído
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onSelect={() => onDuplicate(it)}><Copy className="h-4 w-4 mr-2" /> Duplicar</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => onPrint(it)}><Printer className="h-4 w-4 mr-2" /> Imprimir</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => onDelete(it)} className="text-destructive focus:text-destructive">
                    <Trash2 className="h-4 w-4 mr-2" /> Excluir
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export const ListMode = memo(ListModeBase);
