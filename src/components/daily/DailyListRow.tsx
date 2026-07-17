import { memo } from "react";
import {
  Check, ClipboardList, Copy, FileText, MoreHorizontal, Printer, RotateCcw, Trash2, Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  KIND_META, STATUS_META, deriveStatus, type DailyItem, type DailyKind,
} from "@/lib/daily";
import { PriorityBadge, BlockedBadge } from "@/components/operational";

const KIND_ICON_CLS: Record<DailyKind, { Icon: typeof Video; tint: string; accent: string }> = {
  production: { Icon: Video, tint: "bg-sky-500/10", accent: "text-sky-600 dark:text-sky-400" },
  script: { Icon: FileText, tint: "bg-violet-500/10", accent: "text-violet-600 dark:text-violet-400" },
  recording_day: { Icon: ClipboardList, tint: "bg-amber-500/10", accent: "text-amber-600 dark:text-amber-400" },
};

interface Props {
  item: DailyItem;
  onOpen: (id: string) => void;
  onDuplicate: (id: string) => void;
  onPrint: (id: string) => void;
  onDelete: (id: string) => void;
  onComplete: (id: string) => void;
  onUncomplete: (id: string) => void;
}

function DailyListRowBase({
  item, onOpen, onDuplicate, onPrint, onDelete, onComplete, onUncomplete,
}: Props) {
  const status = deriveStatus(item);
  const st = STATUS_META[status];
  const km = KIND_ICON_CLS[item.kind];
  const id = item.id;

  return (
    <li className={`grid grid-cols-[auto_1fr_auto] sm:grid-cols-[auto_2fr_1fr_1fr_auto_auto] items-center gap-3 px-3 py-2.5 hover:bg-muted/30 transition group ${status === "overdue" ? "bg-destructive/[0.03]" : ""}`}>
      <button
        onClick={() => onOpen(id)}
        className={`h-7 w-7 rounded-md flex items-center justify-center ${km.tint}`}
        aria-label={KIND_META[item.kind].label}
      >
        <km.Icon className={`h-3.5 w-3.5 ${km.accent}`} />
      </button>
      <button onClick={() => onOpen(id)} className="min-w-0 text-left">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-medium text-sm truncate group-hover:text-primary transition">{item.title}</span>
          <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-semibold ${st.cls} inline-flex items-center gap-1`}>
            <span className={`h-1 w-1 rounded-full ${st.dot}`} />{st.short}
          </span>
          <PriorityBadge priority={item.priority} />
          {item.is_blocked && <BlockedBadge reason={item.blocked_reason} />}
        </div>
        <div className="sm:hidden text-[11px] text-muted-foreground truncate">
          {new Date(item.date + "T00:00:00").toLocaleDateString("pt-BR")}
          {item.responsible && ` · ${item.responsible}`} · {item.progress}%
        </div>
      </button>
      <span className="hidden sm:block text-sm text-muted-foreground truncate">{item.responsible ?? "—"}</span>
      <span className={`hidden sm:block text-sm ${status === "overdue" ? "text-destructive font-medium" : "text-muted-foreground"}`}>
        {new Date(item.date + "T00:00:00").toLocaleDateString("pt-BR")}
      </span>
      <div className="hidden sm:flex items-center gap-2 min-w-[100px]">
        <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
          <div className={`h-full ${item.progress >= 100 ? "bg-emerald-500" : status === "overdue" ? "bg-destructive" : "bg-primary"}`} style={{ width: `${item.progress}%` }} />
        </div>
        <span className="text-xs text-muted-foreground tabular-nums w-9 text-right">{item.progress}%</span>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Ações">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => onOpen(id)}>Editar</DropdownMenuItem>
          {item.completed ? (
            <DropdownMenuItem onSelect={() => onUncomplete(id)}>
              <RotateCcw className="h-4 w-4 mr-2" /> Desfazer conclusão
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => onComplete(id)}>
              <Check className="h-4 w-4 mr-2" /> Marcar como concluído
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => onDuplicate(id)}><Copy className="h-4 w-4 mr-2" /> Duplicar</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onPrint(id)}><Printer className="h-4 w-4 mr-2" /> Imprimir</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => onDelete(id)} className="text-destructive focus:text-destructive">
            <Trash2 className="h-4 w-4 mr-2" /> Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}

export const DailyListRow = memo(DailyListRowBase, (prev, next) => {
  const a = prev.item;
  const b = next.item;
  return (
    a.id === b.id &&
    a.updated_at === b.updated_at &&
    a.title === b.title &&
    a.date === b.date &&
    a.responsible === b.responsible &&
    a.progress === b.progress &&
    a.completed === b.completed &&
    a.completed_at === b.completed_at &&
    a.kind === b.kind &&
    prev.onOpen === next.onOpen &&
    prev.onDuplicate === next.onDuplicate &&
    prev.onPrint === next.onPrint &&
    prev.onDelete === next.onDelete &&
    prev.onComplete === next.onComplete &&
    prev.onUncomplete === next.onUncomplete
  );
});
