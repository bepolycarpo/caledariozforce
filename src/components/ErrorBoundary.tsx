import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ error: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div
        role="alert"
        className="min-h-dvh flex items-center justify-center bg-background p-6"
      >
        <div className="max-w-md w-full bg-card border rounded-lg p-6 space-y-4">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold">Algo deu errado</h1>
            <p className="text-sm text-muted-foreground">
              Ocorreu um erro inesperado ao carregar esta tela. Você pode tentar
              novamente ou recarregar o aplicativo.
            </p>
          </div>
          <pre className="text-[11px] bg-muted rounded p-3 overflow-auto max-h-64 whitespace-pre-wrap break-words">
            {this.state.error.message}
            {"\n\n"}
            {this.state.error.stack}
          </pre>

          <div className="flex gap-2">
            <Button variant="outline" onClick={this.handleReset} className="flex-1">
              Tentar novamente
            </Button>
            <Button onClick={this.handleReload} className="flex-1">
              Recarregar
            </Button>
          </div>
        </div>
      </div>
    );
  }
}
