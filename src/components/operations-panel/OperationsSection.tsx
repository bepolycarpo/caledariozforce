import { Component, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createLogger } from "@/lib/logger";

const log = createLogger("operations");

interface SectionShellProps {
  title: string;
  description?: string;
  action?: ReactNode;
  helpId?: string;
  loading?: boolean;
  children: ReactNode;
}

/**
 * Casca visual reutilizável para cada bloco do Painel.
 * Aceita um `helpId` que preenche `data-help-id` — usado pelos tutoriais.
 */
export function OperationsSection({ title, description, action, helpId, children }: SectionShellProps) {
  return (
    <section
      data-help-id={helpId}
      className="rounded-xl border bg-card/60 backdrop-blur-sm p-4 sm:p-5 space-y-3"
      aria-label={title}
    >
      <header className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          {description && (
            <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
          )}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

/**
 * ErrorBoundary local por seção. Um bloco quebrado não derruba o painel.
 * Segue o princípio 11 da Onda 6.1.
 */
interface SBState { hasError: boolean }

export class SectionBoundary extends Component<{ label: string; children: ReactNode }, SBState> {
  state: SBState = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err: unknown) {
    log.error("section failed", { label: this.props.label, err });
  }
  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm">
        <div className="flex items-center gap-2 text-destructive font-medium">
          <AlertTriangle className="h-4 w-4" />
          Não foi possível carregar {this.props.label.toLowerCase()}.
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Você pode continuar usando os demais blocos. Tente atualizar mais tarde.
        </p>
        <Button
          size="sm"
          variant="outline"
          className="mt-3"
          onClick={() => this.setState({ hasError: false })}
        >
          Tentar novamente
        </Button>
      </div>
    );
  }
}
