import { useMemo, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  icon?: LucideIcon;
  title: string;
  hints?: string[]; // will pick one randomly (stable within a session)
  action?: { label: string; onClick: () => void; icon?: LucideIcon };
  className?: string;
  children?: ReactNode;
}

/**
 * Empty state com voz ZFORCE — títulos curtos, dicas com bom humor nerd
 * e ação primária opcional.
 */
export function EmptyState({ icon: Icon, title, hints, action, className = "", children }: Props) {
  const hint = useMemo(() => {
    if (!hints || hints.length === 0) return null;
    return hints[Math.floor(Math.random() * hints.length)];
  }, [hints]);

  const ActionIcon = action?.icon;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-dashed border-border/70 bg-card/60 backdrop-blur-sm p-8 sm:p-12 text-center animate-fade-in ${className}`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-primary/10 blur-3xl"
      />
      {Icon && (
        <div className="relative mx-auto mb-3 inline-flex items-center justify-center h-12 w-12 rounded-2xl border border-primary/25 bg-primary/10 text-primary">
          <Icon className="h-6 w-6" aria-hidden />
        </div>
      )}
      <p className="relative font-display text-base sm:text-lg font-semibold">{title}</p>
      {hint && (
        <p className="relative text-[13px] text-muted-foreground mt-1.5 max-w-md mx-auto">{hint}</p>
      )}
      {children && <div className="relative mt-3">{children}</div>}
      {action && (
        <div className="relative mt-5">
          <Button onClick={action.onClick} size="sm" className="rounded-full">
            {ActionIcon && <ActionIcon className="h-4 w-4 mr-1.5" />}
            {action.label}
          </Button>
        </div>
      )}
    </div>
  );
}
