import { memo } from "react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Info } from "lucide-react";

interface Props {
  label: string;
  value: number | string;
  hint: string;
  tone?: "default" | "warning" | "success" | "danger";
  loading?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}

const TONE: Record<NonNullable<Props["tone"]>, string> = {
  default: "border-border bg-card/60",
  warning: "border-amber-500/40 bg-amber-500/5",
  success: "border-emerald-500/40 bg-emerald-500/5",
  danger: "border-destructive/40 bg-destructive/5",
};

export const OperationsKpiCard = memo(function OperationsKpiCard({
  label, value, hint, tone = "default", loading, onClick, ariaLabel,
}: Props) {
  const inner = (
    <>
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">
        <span>{label}</span>
        <Tooltip>
          <TooltipTrigger asChild>
            <span tabIndex={0} aria-label={`Como calculamos ${label}`} className="inline-flex">
              <Info className="h-3 w-3" aria-hidden />
            </span>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="max-w-[220px] text-xs">{hint}</TooltipContent>
        </Tooltip>
      </div>
      <div className="mt-1 text-2xl font-bold tabular-nums" aria-live="polite">
        {loading ? <span className="inline-block h-6 w-10 rounded bg-muted animate-pulse" aria-hidden /> : value}
      </div>
    </>
  );
  const cls = cn(
    "rounded-xl border p-3 text-left transition-shadow",
    TONE[tone],
    onClick && "hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
  );
  if (onClick) {
    return (
      <button type="button" onClick={onClick} aria-label={ariaLabel ?? label} className={cls}>
        {inner}
      </button>
    );
  }
  return <div className={cls} aria-label={ariaLabel ?? label}>{inner}</div>;
});
