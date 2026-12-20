import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Cookie } from "lucide-react";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "zforce_cookie_consent_v1";

export function CookieConsent() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(STORAGE_KEY)) {
        const t = setTimeout(() => setOpen(true), 800);
        return () => clearTimeout(t);
      }
    } catch {
      /* localStorage indisponível */
    }
  }, []);

  const accept = () => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ accepted: true, at: new Date().toISOString() })
      );
    } catch {
      /* ignore */
    }
    setOpen(false);
  };

  if (!open) return null;

  // Só cookies essenciais: a LGPD não exige aceite para eles. Por isso o aviso
  // é uma faixa discreta de uma linha, que some ao fechar, em vez de um painel
  // cobrindo a tela.
  return (
    <div
      role="status"
      aria-label="Aviso de cookies"
      className="fixed bottom-3 left-1/2 z-[60] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 animate-in fade-in slide-in-from-bottom-2"
    >
      <div className="flex items-center gap-2 rounded-full border border-border/60 bg-background/95 py-1.5 pl-3 pr-1.5 text-xs text-muted-foreground shadow-lg backdrop-blur-xl">
        <Cookie className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
        <span className="flex-1 leading-snug">
          Só cookies essenciais, sem rastreadores.{" "}
          <Link to="/privacidade" className="font-medium text-primary underline-offset-4 hover:underline">
            Privacidade
          </Link>
        </span>
        <Button size="sm" variant="ghost" onClick={accept} className="h-7 rounded-full px-3 text-xs" aria-label="Fechar aviso de cookies">
          OK
        </Button>
      </div>
    </div>
  );
}
