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
    <div className={cn("flex items-center gap-1.5", className)}>
      <Button variant="ghost" size="sm" onClick={handleBack} aria-label={backLabel}>
        <ArrowLeft className="h-4 w-4 mr-1.5" /> {backLabel}
      </Button>
      {!isHome && (
        <Button asChild variant="ghost" size="sm" aria-label="Ir para a tela inicial">
          <Link to="/"><Home className="h-4 w-4 mr-1.5" /> Início</Link>
        </Button>
      )}
    </div>
  );
}
