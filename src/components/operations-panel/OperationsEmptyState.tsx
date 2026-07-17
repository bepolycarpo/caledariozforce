import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Plus, Sparkles } from "lucide-react";

interface Props {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

export function OperationsEmptyState({ title, description, actionLabel, actionHref, onAction }: Props) {
  return (
    <div className="text-center py-6 px-2 border border-dashed rounded-md bg-muted/20">
      <div className="mx-auto h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center mb-2">
        <Sparkles className="h-4 w-4 text-primary" aria-hidden />
      </div>
      <p className="text-sm font-medium">{title}</p>
      <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">{description}</p>
      {actionLabel && (
        <div className="mt-3">
          {actionHref ? (
            <Button asChild size="sm" variant="outline">
              <Link to={actionHref}>{actionLabel}</Link>
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={onAction}>
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              {actionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
