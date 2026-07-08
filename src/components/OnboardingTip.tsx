import { useEffect, useState } from "react";
import { Sparkles, X, Plus, Search, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "onboarding:calendar-tip:v1";

/**
 * Dica leve mostrada no primeiro acesso ao calendário — ensina os 3 atalhos
 * mais úteis (nova postagem, busca rápida, novo podcast) sem bloquear a UI.
 * O usuário pode dispensar; a preferência é lembrada em localStorage.
 */
export function OnboardingTip() {
  const [dismissed, setDismissed] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "1") setDismissed(true);
    } catch { /* noop */ }
  }, []);

  if (dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    try { localStorage.setItem(STORAGE_KEY, "1"); } catch { /* noop */ }
  };

  return (
    <div className="relative rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-4 sm:p-5 shadow-sm">
      <button
        onClick={dismiss}
        aria-label="Dispensar dica de boas-vindas"
        className="absolute top-2 right-2 h-7 w-7 inline-flex items-center justify-center rounded-full text-muted-foreground hover:bg-background/60 transition-colors"
      >
        <X className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="w-full text-left flex items-center gap-3 pr-8 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
      >
        <div className="shrink-0 h-9 w-9 rounded-full bg-primary/15 text-primary inline-flex items-center justify-center">
          <Sparkles className="h-4 w-4" aria-hidden />
        </div>
        <p className="text-sm font-semibold flex-1 min-w-0">
          Bem-vindos à ZFORCE, aonde tudo é feito por nerds para nerds 🤓
        </p>
      </button>

      {expanded && (
        <div className="mt-4 pl-12 animate-fade-in">
          <p className="text-xs text-muted-foreground">Três atalhos que economizam muito tempo:</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-3">
            <Tip
              icon={<Plus className="h-3.5 w-3.5" />}
              kbd="N"
              label="Nova postagem"
              hint="ou clique no + de qualquer dia"
            />
            <Tip
              icon={<Search className="h-3.5 w-3.5" />}
              kbd="/"
              label="Busca rápida"
              hint="encontra postagens, contatos e eventos"
            />
            <Tip
              icon={<Mic className="h-3.5 w-3.5" />}
              label="Novo podcast"
              hint="agenda gravação, edição e publicação de uma vez"
            />
          </ul>
          <div className="mt-4">
            <Button size="sm" variant="secondary" onClick={dismiss}>
              Entendi, vamos começar
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Tip({
  icon,
  kbd,
  label,
  hint,
}: {
  icon: React.ReactNode;
  kbd?: string;
  label: string;
  hint: string;
}) {
  return (
    <li className="rounded-lg border bg-card/60 px-3 py-2">
      <div className="flex items-center gap-1.5 text-[13px] font-medium">
        <span className="text-primary" aria-hidden>{icon}</span>
        <span className="truncate">{label}</span>
        {kbd && (
          <kbd className="ml-auto px-1.5 py-0.5 rounded border bg-muted text-[10px] font-mono">{kbd}</kbd>
        )}
      </div>
      <p className="mt-0.5 text-[11px] text-muted-foreground leading-snug">{hint}</p>
    </li>
  );
}
