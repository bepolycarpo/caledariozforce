import { memo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Clock, AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { OperationItem } from "./types";
import { PriorityBadge, BlockedBadge } from "@/components/operational";
import { formatBlockedReason } from "@/lib/operational-priority";

/**
 * Linha compacta usada em Meu Dia, Pendências e Eventos.
 * Memoizada porque as listas re-renderizam quando qualquer post/daily/event muda.
 */
export const OperationsItemRow = memo(function OperationsItemRow({
  item,
  hint,
}: {
  item: OperationItem;
  hint?: string;
}) {
  const blockedShort = item.isBlocked ? formatBlockedReason(item.blockedReason, 40) : "";
  return (
    <Link
      to={item.href}
      className={cn(
        "flex items-start gap-2.5 rounded-md border bg-card/40 px-3 py-2 text-sm",
        "hover:bg-accent/60 hover:border-primary/40 focus-visible:outline-none",
        "focus-visible:ring-2 focus-visible:ring-primary transition-colors",
      )}
      aria-label={`Abrir ${item.title} — ${item.sourceLabel}`}
    >
      <span aria-hidden className="mt-0.5 shrink-0">
        {item.completed ? (
          <CheckCircle2 className="h-4 w-4 text-success" />
        ) : item.overdue ? (
          <AlertTriangle className="h-4 w-4 text-destructive" />
        ) : (
          <Clock className="h-4 w-4 text-muted-foreground" />
        )}
      </span>
      <span className="flex-1 min-w-0">
        <span className="flex items-center gap-1.5 flex-wrap">
          <span className="truncate font-medium text-foreground/90">{item.title}</span>
          <PriorityBadge priority={item.priority} />
          {item.isBlocked && <BlockedBadge reason={item.blockedReason} />}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
          <span className="uppercase tracking-wide">{item.sourceLabel}</span>
          {item.time && <span>{item.time.slice(0, 5)}</span>}
          {item.responsible && <span className="truncate max-w-[10rem]">{item.responsible}</span>}
          {hint && <span className="text-destructive">{hint}</span>}
        </span>
        {item.isBlocked && blockedShort && (
          <span className="mt-0.5 block truncate text-[11px] text-destructive/90" title={item.blockedReason ?? undefined}>
            {blockedShort}
          </span>
        )}
        {item.isBlocked && item.nextAction && (
          <span className="mt-0.5 block truncate text-[11px] text-muted-foreground" title={item.nextAction}>
            Próxima ação: {item.nextAction}
          </span>
        )}
      </span>
      <ArrowRight aria-hidden className="mt-1 h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
    </Link>
  );
});
