import type { ReactNode } from "react";
import { HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HelpButton } from "./HelpButton";

interface Props {
  title: string;
  description?: string;
  icon?: ReactNode;
  primaryAction?: { label: string; onClick: () => void };
  secondaryAction?: { label: string; onClick: () => void };
  helpTopicId?: string;
  className?: string;
}

/**
 * Estado vazio educativo, com opção de acessar a ajuda contextual.
 * Reutilizável em módulos que precisem orientar novos usuários.
 */
export function HelpEmptyState({
  title,
  description,
  icon,
  primaryAction,
  secondaryAction,
  helpTopicId,
  className,
}: Props) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-border/70 bg-card/40 p-8 ${className ?? ""}`}
    >
      <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-muted/70 text-muted-foreground">
        {icon ?? <HelpCircle className="h-5 w-5" aria-hidden />}
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      {description && (
        <p className="mt-1 text-sm text-muted-foreground max-w-md">{description}</p>
      )}
      {(primaryAction || secondaryAction || helpTopicId) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {primaryAction && (
            <Button size="sm" onClick={primaryAction.onClick}>{primaryAction.label}</Button>
          )}
          {secondaryAction && (
            <Button size="sm" variant="outline" onClick={secondaryAction.onClick}>
              {secondaryAction.label}
            </Button>
          )}
          {helpTopicId && <HelpButton topicId={helpTopicId} showLabel />}
        </div>
      )}
    </div>
  );
}
