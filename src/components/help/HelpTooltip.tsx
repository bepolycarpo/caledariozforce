import type { ReactNode } from "react";
import { HelpCircle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface Props {
  content: ReactNode;
  className?: string;
  ariaLabel?: string;
}

/**
 * Ícone pequeno de ajuda para explicações curtas em controles específicos.
 * Usar com moderação — apenas onde a dúvida for real.
 */
export function HelpTooltip({ content, className, ariaLabel = "Ajuda sobre este controle" }: Props) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={ariaLabel}
          className={`inline-flex items-center justify-center h-5 w-5 rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${className ?? ""}`}
        >
          <HelpCircle className="h-3.5 w-3.5" aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-xs text-xs leading-relaxed">
        {content}
      </TooltipContent>
    </Tooltip>
  );
}
