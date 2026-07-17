import { memo, useCallback, useRef } from "react";
import {
  CalendarIcon, Check, Copy, MoreHorizontal, Printer, RotateCcw, Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  KIND_META, STATUS_META, cardMeta, deriveStatus, progressLabel, type DailyItem,
} from "@/lib/daily";
import { PriorityBadge, BlockedBadge } from "@/components/operational";

interface Props {
  item: DailyItem;
  onOpen: (id: string) => void;
  onHold: (id: string) => void;
  onDuplicate: (id: string) => void;
  onPrint: (id: string) => void;
  onDelete: (id: string) => void;
  onComplete: (id: string) => void;
  onUncomplete: (id: string) => void;
}

function DailyItemCardBase({
  item, onOpen, onHold, onDuplicate, onPrint, onDelete, onComplete, onUncomplete,
}: Props) {
  const status = deriveStatus(item);
  const stMeta = STATUS_META[status];
  const kindMeta = KIND_META[item.kind];
  const dateFmt = new Date(item.date + "T00:00:00").toLocaleDateString("pt-BR");
  const label = progressLabel(item.kind, item.data);
  const metaTokens = cardMeta(item);

  const holdTimer = useRef<number | null>(null);
  const heldRef = useRef(false);

  const startHold = useCallback((e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    heldRef.current = false;
    holdTimer.current = window.setTimeout(() => { heldRef.current = true; onHold(item.id); }, 500);
  }, [item.id, onHold]);

  const cancelHold = useCallback(() => {
    if (holdTimer.current !== null) { window.clearTimeout(holdTimer.current); holdTimer.current = null; }
  }, []);

  const handleClick = useCallback(() => { if (!heldRef.current) onOpen(item.id); }, [item.id, onOpen]);
  const handleKey = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(item.id); }
  }, [item.id, onOpen]);
  const handleContext = useCallback((e: React.MouseEvent) => { e.preventDefault(); onHold(item.id); }, [item.id, onHold]);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={handleKey}
      onContextMenu={handleContext}
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      className={`relative text-left bg-card border rounded-lg p-3 hover:shadow-md hover:border-primary/50 transition group select-none cursor-pointer ${stMeta.ring} ${item.completed ? "opacity-70" : ""}`}
    >
      <div className="absolute top-1.5 right-1.5 flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition" onClick={(e) => e.stopPropagation()}>
        {item.completed ? (
          <Button
            size="icon" variant="ghost" className="h-7 w-7 text-emerald-600"
            aria-label="Desfazer conclusão"
            onClick={(e) => { e.stopPropagation(); onUncomplete(item.id); }}
          ><RotateCcw className="h-3.5 w-3.5" /></Button>
        ) : (
          <Button
            size="icon" variant="ghost" className="h-7 w-7 text-emerald-700 hover:bg-emerald-500/10"
            aria-label="Marcar como concluído"
            onClick={(e) => { e.stopPropagation(); onComplete(item.id); }}
          ><Check className="h-4 w-4" /></Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Ações">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onCloseAutoFocus={(e) => e.preventDefault()}>
            <DropdownMenuItem onSelect={() => onOpen(item.id)}>Editar</DropdownMenuItem>
            {item.completed ? (
              <DropdownMenuItem onSelect={() => onUncomplete(item.id)}>
                <RotateCcw className="h-4 w-4 mr-2" /> Desfazer conclusão
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onSelect={() => onComplete(item.id)}>
                <Check className="h-4 w-4 mr-2" /> Marcar como concluído
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onSelect={() => onDuplicate(item.id)}><Copy className="h-4 w-4 mr-2" /> Duplicar</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onPrint(item.id)}><Printer className="h-4 w-4 mr-2" /> Imprimir</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => onDelete(item.id)} className="text-destructive focus:text-destructive">
              <Trash2 className="h-4 w-4 mr-2" /> Excluir
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex items-start justify-between gap-2 mb-2 pr-8">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
            <span className={`inline-flex h-4 w-4 rounded items-center justify-center ${kindMeta.tint}`}>
              <kindMeta.icon className={`h-2.5 w-2.5 ${kindMeta.accent}`} />
            </span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${stMeta.cls} inline-flex items-center gap-1`}>
              <span className={`h-1.5 w-1.5 rounded-full ${stMeta.dot}`} />
              {stMeta.short}
            </span>
            <PriorityBadge priority={item.priority} />
            {item.is_blocked && <BlockedBadge reason={item.blocked_reason} />}
          </div>
          <h4 className={`font-semibold text-sm leading-tight group-hover:text-primary transition line-clamp-2 ${item.completed ? "line-through text-muted-foreground" : ""}`}>
            {item.completed && <Check className="inline h-3.5 w-3.5 mr-1 text-emerald-600" />}
            {item.title}
          </h4>
          {item.completed && item.completed_at && (
            <div className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-0.5">
              ✓ Concluído {new Date(item.completed_at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
            </div>
          )}
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-1 flex-wrap">
            <CalendarIcon className="h-3 w-3" />
            <span className={status === "overdue" ? "text-destructive font-medium" : ""}>{dateFmt}</span>
            {item.responsible && <span>· {item.responsible}</span>}
            {metaTokens.map((t) => <span key={t}>· {t}</span>)}
          </div>
        </div>
        <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${kindMeta.tint} ${kindMeta.accent} shrink-0`}>
          {label}
        </span>
      </div>
      <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full transition-all ${item.progress >= 100 ? "bg-emerald-500" : status === "overdue" ? "bg-destructive" : "bg-primary"}`}
          style={{ width: `${item.progress}%` }}
        />
      </div>
      {item.notes && <p className="text-[11px] text-muted-foreground/80 mt-2 line-clamp-2">{item.notes}</p>}
    </div>
  );
}

export const DailyItemCard = memo(DailyItemCardBase, (prev, next) => {
  const a = prev.item;
  const b = next.item;
  return (
    a.id === b.id &&
    a.updated_at === b.updated_at &&
    a.title === b.title &&
    a.date === b.date &&
    a.responsible === b.responsible &&
    a.notes === b.notes &&
    a.progress === b.progress &&
    a.completed === b.completed &&
    a.completed_at === b.completed_at &&
    a.kind === b.kind &&
    prev.onOpen === next.onOpen &&
    prev.onHold === next.onHold &&
    prev.onDuplicate === next.onDuplicate &&
    prev.onPrint === next.onPrint &&
    prev.onDelete === next.onDelete &&
    prev.onComplete === next.onComplete &&
    prev.onUncomplete === next.onUncomplete
  );
});
