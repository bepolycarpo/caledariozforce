import { memo } from "react";
import { Ban } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBlockedReason } from "@/lib/operational-priority";

interface Props {
  reason?: string | null;
  className?: string;
  /** Mostra motivo truncado ao lado. */
  showReason?: boolean;
}

function BlockedBadgeBase({ reason, className, showReason = false }: Props) {
  const truncated = showReason ? formatBlockedReason(reason, 40) : "";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-destructive/15 text-destructive px-1.5 py-0.5 text-[10px] font-semibold",
        className,
      )}
      aria-label={reason ? `Bloqueado: ${reason}` : "Bloqueado"}
      title={reason ?? undefined}
    >
      <Ban aria-hidden className="h-3 w-3" />
      Bloqueado
      {truncated && <span className="font-normal opacity-90">· {truncated}</span>}
    </span>
  );
}

export const BlockedBadge = memo(BlockedBadgeBase);
