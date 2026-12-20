import { Link, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface BackHomeButtonsProps {
  className?: string;
  /** Rota alvo do botão "Voltar" quando não há histórico. Default: "/" */
  fallbackTo?: string;
  /** Rótulo do botão Voltar. Default: "Voltar" */
  backLabel?: string;
}

/**
 * Par de botões padrão para navegação em páginas internas:
 * - "Voltar": usa o histórico do navegador (fallback: `fallbackTo`).
 * - "Início": vai direto para a home ("/").
 * Oculta o botão "Início" quando a página atual já é a home.
 */
export function BackHomeButtons({ className, fallbackTo = "/", backLabel = "Voltar" }: BackHomeButtonsProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === "/";

  const handleBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate(fallbackTo);
  };

  return (
    <div className={cn("flex shrink-0 items-center gap-0.5 sm:gap-1.5", className)}>
      {/* No celular só os ícones: o título da tela ganha a linha inteira. */}
      <Button variant="ghost" size="sm" onClick={handleBack} aria-label={backLabel} className="h-9 w-9 p-0 sm:h-9 sm:w-auto sm:px-3">
        <ArrowLeft className="h-4 w-4 sm:mr-1.5" /> <span className="hidden sm:inline">{backLabel}</span>
      </Button>
      {!isHome && (
        <Button asChild variant="ghost" size="sm" aria-label="Ir para a tela inicial" className="h-9 w-9 p-0 sm:h-9 sm:w-auto sm:px-3">
          <Link to="/"><Home className="h-4 w-4 sm:mr-1.5" /> <span className="hidden sm:inline">Início</span></Link>
        </Button>
      )}
    </div>
  );
}
