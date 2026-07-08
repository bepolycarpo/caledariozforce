import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Cookie, X } from "lucide-react";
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

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Aviso de cookies"
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-2xl animate-in fade-in slide-in-from-bottom-4"
    >
      <div className="rounded-2xl border border-border/60 bg-background/95 p-4 shadow-2xl backdrop-blur-xl sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Cookie className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="flex-1 space-y-2">
            <h2 className="text-sm font-semibold text-foreground">
              Nós valorizamos sua privacidade
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Usamos apenas cookies essenciais para manter sua sessão ativa e o
              funcionamento do calendário. Não utilizamos rastreadores nem
              publicidade. Ao continuar, você concorda com nossa{" "}
              <Link
                to="/privacidade"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                Política de Privacidade
              </Link>{" "}
              (LGPD).
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button size="sm" onClick={accept} className="rounded-full">
                Entendi e aceitar
              </Button>
              <Button
                size="sm"
                variant="ghost"
                asChild
                className="rounded-full"
              >
                <Link to="/privacidade">Saber mais</Link>
              </Button>
            </div>
          </div>
          <button
            type="button"
            onClick={accept}
            aria-label="Fechar aviso"
            className="rounded-full p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
