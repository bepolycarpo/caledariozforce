import * as React from "react";
import { AlertTriangle, Info, CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "warning" | "info" | "success" | "danger";

const toneClass: Record<Tone, string> = {
  warning: "border-warning/40 bg-warning/10 text-warning-foreground dark:text-warning",
  info: "border-info/40 bg-info/10 text-info",
  success: "border-success/40 bg-success/10 text-success",
  danger: "border-destructive/40 bg-destructive/10 text-destructive",
};

const toneIcon: Record<Tone, React.ComponentType<{ className?: string }>> = {
  warning: AlertTriangle,
  info: Info,
  success: CheckCircle2,
  danger: AlertCircle,
};

export function InlineAlert({
  tone = "warning",
  icon = true,
  className,
  children,
}: {
  tone?: Tone;
  icon?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const Icon = toneIcon[tone];
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed",
        toneClass[tone],
        className,
      )}
    >
      {icon && <Icon className="h-3.5 w-3.5 mt-0.5 shrink-0" aria-hidden />}
      <span className="min-w-0">{children}</span>
    </div>
  );
}
