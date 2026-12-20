import { useEffect, useState } from "react";
import { BellRing, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { isCurrentlySubscribed, isPushSupported, subscribeToPush } from "@/lib/push";

const DISMISS_KEY = "zforce:push-invite-dismissed-until";
const SNOOZE_DAYS = 7;

function isIOS() {
  return typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent);
}
function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}
function snoozed(): boolean {
  try {
    const until = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
    return until > Date.now();
  } catch {
    return false;
  }
}

type Mode = "hidden" | "ask" | "ios-install";

/**
 * Convite na tela inicial para ativar as notificações da agenda no celular/computador.
 * Some quando a pessoa já está inscrita, bloqueou no navegador ou pediu "Agora não" (volta em 7 dias).
 */
export function PushInvite() {
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>("hidden");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!user || snoozed()) return;
      if (!isPushSupported()) {
        // iPhone só recebe notificação com o app na Tela de Início.
        if (isIOS() && !isStandalone() && alive) setMode("ios-install");
        return;
      }
      if (Notification.permission === "denied") return;
      const subscribed = await isCurrentlySubscribed().catch(() => false);
      if (alive && !subscribed) setMode("ask");
    })();
    return () => {
      alive = false;
    };
  }, [user]);

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now() + SNOOZE_DAYS * 86_400_000));
    } catch {
      /* noop */
    }
    setMode("hidden");
  };

  const enable = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const sub = await subscribeToPush(user.id);
      if (sub) {
        toast.success("Notificações ativadas! Você vai ser avisado das postagens e mensagens.");
        setMode("hidden");
      } else if (Notification.permission === "denied") {
        toast.error("O navegador bloqueou. Toque no cadeado ao lado do endereço e permita notificações.");
        setMode("hidden");
      } else {
        toast.info("Não foi dessa vez. Você pode ativar depois em Meu perfil.");
      }
    } catch {
      toast.error("Não consegui ativar agora. Tente de novo em Meu perfil.");
    } finally {
      setBusy(false);
    }
  };

  if (mode === "hidden") return null;

  return (
    <section
      aria-label="Ativar notificações"
      className={[
        "flex flex-col gap-3 rounded-2xl border border-primary/30 p-4 sm:flex-row sm:items-center animate-in fade-in",
        // Celular: flutua acima do menu de baixo, para ser visto logo ao abrir.
        "fixed inset-x-3 z-40 bottom-[calc(5.75rem+env(safe-area-inset-bottom,0px))] bg-card shadow-premium-lg slide-in-from-bottom-2",
        // Computador: fica no topo da agenda.
        "md:relative md:inset-auto md:bottom-auto md:z-auto md:mb-4 md:bg-primary/[0.07] md:shadow-none md:slide-in-from-top-1",
      ].join(" ")}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
          <BellRing className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 pr-6 sm:pr-0">
          <p className="text-sm font-semibold">Ative as notificações da agenda</p>
          <p className="text-xs text-muted-foreground">
            {mode === "ios-install"
              ? "No iPhone: toque em Compartilhar e depois em “Adicionar à Tela de Início”. Abra a ZFORCE por lá e ative."
              : "Receba aviso de postagem chegando, atrasada e mensagem nova, mesmo com o app fechado."}
          </p>
        </div>
      </div>
      {mode === "ask" && (
        <div className="flex items-center gap-2 sm:shrink-0">
          <Button size="sm" onClick={enable} disabled={busy} className="flex-1 sm:flex-none">
            <BellRing />
            {busy ? "Ativando…" : "Ativar"}
          </Button>
          <Button size="sm" variant="ghost" onClick={dismiss} className="flex-1 sm:flex-none">
            Agora não
          </Button>
        </div>
      )}
      <button
        type="button"
        onClick={dismiss}
        aria-label="Fechar convite de notificações"
        className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-foreground sm:hidden"
      >
        <X className="h-4 w-4" />
      </button>
    </section>
  );
}
