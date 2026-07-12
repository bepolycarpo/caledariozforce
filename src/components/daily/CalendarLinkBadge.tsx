import { CalendarCheck2, CalendarClock, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  linked: boolean;
  count?: number;
  onOpen?: () => void;
  className?: string;
}

/**
 * Selo compacto que mostra ao usuário se o item já está sincronizado com o
 * calendário e permite abrir a agenda para conferir.
 */
export function CalendarLinkBadge({ linked, count = 0, onOpen, className }: Props) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs",
        linked
          ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300"
          : "border-dashed border-muted-foreground/30 bg-muted/30 text-muted-foreground",
        className,
      )}
    >
      <div className="flex items-center gap-2 min-w-0">
        {linked ? (
          <CalendarCheck2 className="h-4 w-4 shrink-0" />
        ) : (
          <CalendarClock className="h-4 w-4 shrink-0" />
        )}
        <span className="truncate">
          {linked
            ? count > 1
              ? `Sincronizado com o calendário · ${count} eventos`
              : "Sincronizado com o calendário"
            : "Será adicionado ao calendário ao salvar"}
        </span>
      </div>
      {linked && onOpen && (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={onOpen}
          className="h-7 gap-1 text-xs text-emerald-700 hover:text-emerald-800 dark:text-emerald-300"
        >
          Ver <ExternalLink className="h-3 w-3" />
        </Button>
      )}
    </div>
  );
}
