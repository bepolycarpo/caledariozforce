import { BackHomeButtons } from "@/components/BackHomeButtons";
import { Link } from "react-router-dom";
import { CalendarClock, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HelpButton } from "@/components/help";
import { CreateNewMenu, type CreateNewKind } from "@/components/CreateNewMenu";
import { Plus, ChevronDown } from "lucide-react";

interface Props {
  today: string;
  onCreateNew?: (kind: CreateNewKind) => void;
}

/**
 * Cabeçalho do Painel de Operações. Sem lógica de dados —
 * apenas título, data, ajuda contextual e um menu de criação
 * que reutiliza os fluxos existentes de "Criar novo".
 */
export function OperationsHeader({ today, onCreateNew }: Props) {
  return (
    <header className="border-b bg-card/70 backdrop-blur sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center gap-3">
        <BackHomeButtons />
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-semibold flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-primary" aria-hidden /> Painel de Operações
          </h1>
          <p className="hidden sm:block text-xs text-muted-foreground">
            Acompanhe o que exige atenção e organize as próximas ações da equipe · {today}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <HelpButton topicId="operations-panel" />
          {onCreateNew && (
            <CreateNewMenu onSelect={onCreateNew}>
              <Button size="sm" className="gap-1.5">
                <Plus className="h-4 w-4" /> Novo
                <ChevronDown className="h-3.5 w-3.5 opacity-70" />
              </Button>
            </CreateNewMenu>
          )}
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link to="/ajuda">
              <HelpCircle className="h-4 w-4 mr-1.5" /> Central de Ajuda
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
