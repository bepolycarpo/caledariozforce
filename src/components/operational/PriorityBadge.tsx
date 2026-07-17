import { memo } from "react";
import { AlertTriangle, ArrowUp, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { normalizePriority, priorityLabel, type OperationalPriority } from "@/lib/operational-priority";

interface Props {
  priority: OperationalPriority | string | null | undefined;
  /** Se true, exibe também prioridade Normal. Padrão false para reduzir ruído. */
  showNormal?: boolean;
  className?: string;
}

const STYLE: Record<OperationalPriority, { cls: string; Icon: typeof Minus }> = {
  low: {
    cls: "bg-muted text-muted-foreground",
    Icon: Minus,
  },
  normal: {
    cls: "bg-muted/60 text-muted-foreground",
    Icon: Minus,
  },
  high: {
    cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    Icon: ArrowUp,
  },
  urgent: {
    cls: "bg-destructive/15 text-destructive",
    Icon: AlertTriangle,
  },
};

function PriorityBadgeBase({ priority, showNormal = false, className }: Props) {
  const p = normalizePriority(priority);
  if ((p === "normal" || p === "low") && !showNormal) return null;
  const { cls, Icon } = STYLE[p];
  const label = priorityLabel(p);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
        cls,
        className,
      )}
      aria-label={`Prioridade ${label}`}
    >
      <Icon aria-hidden className="h-3 w-3" />
      {label}
    </span>
  );
}

export const PriorityBadge = memo(PriorityBadgeBase);
